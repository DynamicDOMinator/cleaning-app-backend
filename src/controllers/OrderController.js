const orderService = require('../services/OrderService');
const orderRepository = require('../repositories/OrderRepository');
const { uploadToCloudinary } = require('../config/cloudinary');
const { success, created, paginated, notFound } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

/**
 * POST /api/v1/orders
 */
const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.user._id, req.body);
  return created(res, order, 'Order created successfully');
});

/**
 * GET /api/v1/orders
 */
const getOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  const filter = {};

  // Customers only see their own orders
  if (req.user.role === 'customer') filter.customer = req.user._id;
  // Employees only see their assigned orders
  else if (req.user.role === 'employee') filter.employee = req.user._id;

  if (status) filter.status = status;

  const result = await orderRepository.getCustomerOrders
    ? (req.user.role === 'customer'
        ? await orderRepository.getCustomerOrders(req.user._id, { page, limit })
        : req.user.role === 'employee'
          ? await orderRepository.getEmployeeOrders(req.user._id, filter, { page, limit })
          : await orderRepository.findAll(filter, { page, limit, populate: ['customer', 'employee', 'address'] })
      )
    : await orderRepository.findAll(filter, { page, limit });

  return paginated(res, result);
});

/**
 * GET /api/v1/orders/:id
 */
const getOrder = asyncHandler(async (req, res) => {
  const order = await orderRepository.findByOrderNumber(req.params.id) ||
    await orderRepository.findById(req.params.id, {
      populate: [
        { path: 'customer', select: 'name phone email avatar' },
        { path: 'employee', select: 'name phone avatar' },
        { path: 'address' },
        { path: 'items.service', select: 'name nameAr image' },
      ],
    });

  if (!order) return notFound(res, 'Order not found');
  return success(res, order);
});

/**
 * PATCH /api/v1/orders/:id/status
 */
const updateStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    req.user._id,
    req.user.role,
    req.body
  );
  return success(res, order, 'Order status updated');
});

/**
 * POST /api/v1/orders/:id/otp
 */
const generateCompletionOTP = asyncHandler(async (req, res) => {
  const result = await orderService.generateCompletionOTP(req.params.id, req.user._id);
  return success(res, result);
});

/**
 * POST /api/v1/orders/:id/complete
 */
const completeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.completeOrder(req.params.id, req.user._id, req.body);
  return success(res, order, 'Order completed successfully');
});

/**
 * POST /api/v1/orders/:id/images
 */
const uploadImages = asyncHandler(async (req, res) => {
  const { imageType } = req.body; // 'before' | 'after'
  if (!req.files?.length) return notFound(res, 'No images uploaded');

  const uploads = await Promise.all(
    req.files.map(file =>
      uploadToCloudinary(file.buffer, `united-cleaning/orders/${req.params.id}/${imageType}`)
    )
  );

  const imageUrls = uploads.map(r => ({ url: r.secure_url, publicId: r.public_id }));
  const order = await orderService.uploadJobImages(req.params.id, req.user._id, imageType, imageUrls);
  return success(res, order, 'Images uploaded');
});

/**
 * POST /api/v1/orders/:id/calculate
 */
const calculatePrice = asyncHandler(async (req, res) => {
  const pricing = await orderService.calculateOrderPricing(
    req.body.items,
    req.body.couponCode,
    req.user._id
  );
  return success(res, pricing, 'Price calculated');
});

/**
 * GET /api/v1/orders/today (employee)
 */
const getTodayOrders = asyncHandler(async (req, res) => {
  const orders = await orderRepository.getEmployeeTodayOrders(req.user._id);
  return success(res, orders);
});

/**
 * GET /api/v1/orders/stats (admin)
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await orderRepository.getDashboardStats();
  return success(res, stats);
});

module.exports = {
  createOrder, getOrders, getOrder, updateStatus,
  generateCompletionOTP, completeOrder, uploadImages,
  calculatePrice, getTodayOrders, getDashboardStats,
};
