const orderRepository = require('../repositories/OrderRepository');
const serviceRepository = require('../repositories/ServiceRepository');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const Address = require('../models/Address');
const Service = require('../models/Service');
const { Wallet, Transaction } = require('../models/Wallet');
const Notification = require('../models/Notification');
const { sendMulticastNotification } = require('../utils/fcm');
const { generateOTP, hashToken } = require('../utils/tokens');
const { calculateTax } = require('../utils/helpers');
const AppError = require('../utils/AppError');
const userRepository = require('../repositories/UserRepository');
const { getIo } = require('../sockets');
const { uploadToCloudinary } = require('../config/cloudinary');

class OrderService {
  /**
   * Calculate order pricing from items
   */
  async calculateOrderPricing(items, couponCode = null, customerId = null) {
    let subtotal = 0;

    const processedItems = await Promise.all(items.map(async (item) => {
      const service = await Service.findById(item.service);
      if (!service || !service.isActive) throw new AppError(`Service not available`, 400);

      let unitPrice = item.unitPrice || service.basePrice;
      let totalPrice = item.totalPrice !== undefined ? item.totalPrice : (unitPrice * (item.quantity || 1));

      if (item.options?.isPackage || item.unitPrice) {
        unitPrice = item.unitPrice || item.totalPrice || service.basePrice;
        totalPrice = item.totalPrice !== undefined ? item.totalPrice : unitPrice * (item.quantity || 1);
      }
      // Area-based pricing (carpet, curtain) if not already set
      else if (!item.totalPrice && service.priceUnit === 'per_sqm' && item.width && item.length) {
        const area = item.width * item.length;
        unitPrice = service.basePrice;
        totalPrice = area * unitPrice;
        item.area = area;
      }
      // Option-based pricing if not set
      else if (!item.totalPrice && item.options && Object.keys(item.options).length) {
        let optionPrice = 0;
        for (const [key, selectedKey] of Object.entries(item.options)) {
          const option = service.pricingOptions?.find(o => o.key === selectedKey);
          const extra = service.extraCharges?.find(e => e.key === selectedKey);
          if (option) optionPrice += option.price;
          if (extra) optionPrice += extra.price;
        }
        unitPrice = optionPrice || service.basePrice;
        totalPrice = unitPrice * (item.quantity || 1);
      } else if (item.totalPrice === undefined) {
        totalPrice = unitPrice * (item.quantity || 1);
      }

      subtotal += totalPrice;

      return {
        service: service._id,
        serviceName: item.serviceName || service.name,
        serviceNameAr: item.serviceNameAr || service.nameAr,
        serviceType: service.serviceType,
        options: item.options || {},
        rooms: item.rooms || item.options?.rooms || [],
        areaDetails: item.areaDetails || item.options?.areaDetails || null,
        quantity: item.quantity || 1,
        unitPrice,
        totalPrice,
        width: item.width,
        length: item.length,
        area: item.area,
        notes: item.notes,
      };
    }));

    // Apply coupon
    let couponDiscount = 0;
    let appliedCoupon = null;
    if (couponCode && customerId) {
      const coupon = await Coupon.findOne({ code: couponCode.toUpperCase() });
      if (coupon) {
        const validity = coupon.isValid(customerId, subtotal);
        if (validity.valid) {
          couponDiscount = coupon.calculateDiscount(subtotal);
          appliedCoupon = coupon;
        }
      }
    }

    const discountedSubtotal = subtotal - couponDiscount;
    const total = discountedSubtotal;

    return {
      processedItems,
      subtotal,
      couponCode: appliedCoupon?.code,
      couponDiscount,
      taxAmount: 0,
      taxPercent: 0,
      total: Math.max(0, total),
      appliedCoupon,
    };
  }

  /**
   * Create a new order
   */
  async createOrder(customerId, orderData) {
    const { items, address, scheduledDate, scheduledTime, isSameDay, paymentMethod, couponCode, customerNotes, instapayReceipt } = orderData;

    // Validate address belongs to customer
    const addr = await Address.findOne({ _id: address, user: customerId });
    if (!addr) throw new AppError('Address not found', 404);

    const pricing = await this.calculateOrderPricing(items, couponCode, customerId);

    // Handle wallet payment
    if (paymentMethod === 'wallet') {
      const wallet = await Wallet.findOne({ user: customerId });
      if (!wallet || wallet.balance < pricing.total) {
        throw new AppError('Insufficient wallet balance', 400);
      }
    }

    let instapayReceiptUrl = null;
    if (instapayReceipt) {
      try {
        const base64Data = instapayReceipt.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const uploadRes = await uploadToCloudinary(buffer, 'united-cleaning/receipts');
        instapayReceiptUrl = uploadRes.secure_url;
      } catch (err) {
        console.error('Failed to upload instapay receipt', err);
      }
    }

    const order = await orderRepository.create({
      customer: customerId,
      address: addr._id,
      addressSnapshot: addr.toObject(),
      items: pricing.processedItems,
      scheduledDate,
      scheduledTime,
      isSameDay,
      subtotal: pricing.subtotal,
      couponCode: pricing.couponCode,
      couponDiscount: pricing.couponDiscount,
      taxPercent: pricing.taxPercent,
      taxAmount: pricing.taxAmount,
      total: pricing.total,
      paymentMethod,
      customerNotes,
      instapayReceipt: instapayReceiptUrl,
    });

    // Mark coupon as used
    if (pricing.appliedCoupon) {
      await Coupon.findByIdAndUpdate(pricing.appliedCoupon._id, {
        $inc: { usedCount: 1 },
        $push: {
          usageHistory: {
            user: customerId,
            order: order._id,
            discountApplied: pricing.couponDiscount,
          },
        },
      });
    }

    // Deduct wallet if chosen
    if (paymentMethod === 'wallet') {
      const wallet = await Wallet.findOne({ user: customerId });
      await wallet.debit(pricing.total);
      await Transaction.create({
        wallet: wallet._id,
        user: customerId,
        order: order._id,
        type: 'payment',
        amount: pricing.total,
        balanceBefore: wallet.balance + pricing.total,
        balanceAfter: wallet.balance,
        description: `Payment for order ${order.orderNumber}`,
        descriptionAr: `دفع للطلب ${order.orderNumber}`,
        status: 'completed',
      });

      await Order.findByIdAndUpdate(order._id, { paymentStatus: 'paid', paidAt: new Date() });
    }

    // Notify admins via socket
    const io = getIo();
    if (io) io.to('admins').emit('new_order', { orderId: order._id, orderNumber: order.orderNumber });

    // Send push to admins
    const admins = await userRepository.findAll({ role: { $in: ['admin', 'call_center'] } });
    const tokens = admins.data.flatMap(a => a.fcmTokens || []);
    if (tokens.length) {
      sendMulticastNotification({
        tokens,
        title: 'New Order',
        body: `New order #${order.orderNumber} received`,
        data: { type: 'new_order', orderId: order._id.toString() },
      });
    }

    return order;
  }

  /**
   * Update order status (admin/supervisor/employee)
   */
  async updateOrderStatus(orderId, actorId, actorRole, { status, employeeId, note, cancelReason }) {
    const order = await orderRepository.findById(orderId, { lean: false });
    if (!order) throw new AppError('Order not found', 404);

    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['assigned', 'cancelled'],
      assigned: ['on_the_way', 'cancelled'],
      on_the_way: ['started'],
      started: ['completed'],
      completed: [],
      cancelled: [],
    };

    if (!allowedTransitions[order.status]?.includes(status)) {
      throw new AppError(`Cannot transition from ${order.status} to ${status}`, 400);
    }

    const updateData = { status, statusHistory: order.statusHistory };

    if (status === 'assigned' && employeeId) {
      updateData.employee = employeeId;
      updateData.assignedBy = actorId;
    }

    if (status === 'cancelled') {
      if (actorRole === 'customer') {
        const orderCreationTime = new Date(order.createdAt).getTime();
        const diffHours = (Date.now() - orderCreationTime) / (1000 * 60 * 60);
        if (diffHours > 24) {
          throw new AppError('عذراً، يمكن إلغاء الطلب خلال أول 24 ساعة فقط من وقت إنشائه', 400);
        }
      }

      if (!cancelReason || cancelReason.trim() === '') {
        throw new AppError('يرجى كتابة أو تحديد سبب الإلغاء', 400);
      }

      updateData.cancelReason = cancelReason.trim();
      updateData.cancelledBy = actorId;

      // Refund wallet if paid
      if (order.paymentStatus === 'paid' && order.paymentMethod === 'wallet') {
        const wallet = await Wallet.findOne({ user: order.customer });
        await wallet.credit(order.total);
        await Transaction.create({
          wallet: wallet._id,
          user: order.customer,
          order: order._id,
          type: 'refund',
          amount: order.total,
          description: `Refund for cancelled order ${order.orderNumber}`,
          descriptionAr: `استرداد للطلب الملغى ${order.orderNumber}`,
          status: 'completed',
        });
        updateData.paymentStatus = 'refunded';
        updateData.refundAmount = order.total;
        updateData.refundedAt = new Date();
      }
    }

    if (status === 'started') updateData.startedAt = new Date();
    if (status === 'completed') {
      updateData.completedAt = new Date();
      updateData.paymentStatus = 'paid';
    }

    const updatedOrder = await orderRepository.updateById(orderId, updateData);

    // Real-time update to customer
    const io = getIo();
    if (io) {
      io.to(`user_${order.customer}`).emit('order_status_updated', {
        orderId: order._id,
        status,
        orderNumber: order.orderNumber,
      });
    }

    // DB notification
    await Notification.create({
      recipient: order.customer,
      type: `order_${status.replace('_', '')}` ,
      title: 'Order Update',
      titleAr: 'تحديث الطلب',
      body: `Your order #${order.orderNumber} status: ${status}`,
      bodyAr: `طلبك رقم #${order.orderNumber} حالته: ${status}`,
      refModel: 'Order',
      refId: order._id,
      data: { orderId: order._id.toString(), orderNumber: order.orderNumber },
    });

    return updatedOrder;
  }

  /**
   * Generate completion OTP (sent to customer)
   */
  async generateCompletionOTP(orderId, employeeId) {
    const order = await orderRepository.findById(orderId, { lean: false });
    if (!order) throw new AppError('Order not found', 404);
    if (order.employee?.toString() !== employeeId.toString()) throw new AppError('Not your order', 403);
    if (order.status !== 'started') throw new AppError('Order must be started first', 400);

    const otp = generateOTP(6);
    const hashedOtp = hashToken(otp);

    await orderRepository.updateById(orderId, {
      completionOtp: hashedOtp,
      completionOtpExpires: new Date(Date.now() + 600000),
    });

    // Send OTP to customer
    const io = getIo();
    if (io) {
      io.to(`user_${order.customer}`).emit('completion_otp', { otp, orderId: order._id });
    }

    const customerUser = await userRepository.findById(order.customer);
    if (customerUser?.fcmTokens?.length) {
      sendMulticastNotification({
        tokens: customerUser.fcmTokens,
        title: 'Job Completion Code',
        body: `Your completion code: ${otp}`,
        data: { type: 'completion_otp', orderId: order._id.toString() },
      });
    }

    return { message: 'OTP sent to customer' };
  }

  /**
   * Complete order with OTP verification
   */
  async completeOrder(orderId, employeeId, { completionOtp, employeeNotes, customerSignature }) {
    const order = await orderRepository.findById(orderId, {
      select: '+completionOtp +completionOtpExpires',
      lean: false,
    });
    if (!order) throw new AppError('Order not found', 404);
    if (order.employee?.toString() !== employeeId.toString()) throw new AppError('Not your order', 403);

    if (!order.completionOtp) throw new AppError('Completion OTP not generated', 400);
    if (order.completionOtpExpires < new Date()) throw new AppError('OTP expired', 400);
    if (order.completionOtp !== hashToken(completionOtp)) throw new AppError('Invalid OTP', 400);

    const updateData = {
      status: 'completed',
      completedAt: new Date(),
      isOtpVerified: true,
      employeeNotes,
      customerSignature,
      paymentStatus: order.paymentMethod === 'cash' ? 'paid' : order.paymentStatus,
      paidAt: order.paymentMethod === 'cash' ? new Date() : order.paidAt,
    };

    const completed = await orderRepository.updateById(orderId, updateData);

    // Update employee stats
    const Employee = require('../models/Employee');
    await Employee.findOneAndUpdate(
      { user: employeeId },
      { $inc: { totalJobsCompleted: 1 }, isOnJob: false, currentOrder: null }
    );

    // Notify customer to review
    await Notification.create({
      recipient: order.customer,
      type: 'review_request',
      title: 'Rate your experience',
      titleAr: 'قيّم تجربتك',
      body: 'How was your cleaning service? Leave a review!',
      bodyAr: 'كيف كانت خدمة النظافة؟ اترك تقييمك!',
      refModel: 'Order',
      refId: order._id,
      data: { orderId: order._id.toString(), type: 'review_request' },
    });

    return completed;
  }

  /**
   * Upload job images (before/after)
   */
  async uploadJobImages(orderId, employeeId, imageType, imageUrls) {
    const order = await orderRepository.findById(orderId, { lean: false });
    if (!order) throw new AppError('Order not found', 404);
    if (order.employee?.toString() !== employeeId.toString()) throw new AppError('Not your order', 403);

    const field = imageType === 'before' ? 'beforeImages' : 'afterImages';
    const updated = await orderRepository.updateById(orderId, {
      [field]: imageUrls,
    });

    return updated;
  }
}

module.exports = new OrderService();
