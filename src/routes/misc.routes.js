const express = require('express');
const router = express.Router();
const Banner = require('../models/Banner');
const Setting = require('../models/Setting');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { success, created, paginated, notFound } = require('../utils/response');
const { uploadImage, handleUploadError } = require('../middlewares/upload.middleware');
const { uploadToCloudinary } = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');

// ─── Banner Routes ────────────────────────────────────────────────────────────
const bannerRouter = express.Router();

bannerRouter.get('/', asyncHandler(async (req, res) => {
  const { audience = 'all', all = 'false' } = req.query;
  const filter = {};
  
  if (all !== 'true') {
    filter.isActive = true;
    const now = new Date();
    filter.$and = [
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ];
  }
  
  if (audience !== 'all') filter.$or = [{ targetAudience: audience }, { targetAudience: 'all' }];
  
  const banners = await Banner.find(filter).sort({ sortOrder: 1 }).lean();
  return success(res, banners);
}));

bannerRouter.post('/', authenticate, authorize('super_admin', 'admin'), uploadImage('image'), handleUploadError, asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const r = await uploadToCloudinary(req.file.buffer, 'united-cleaning/banners');
    imageData = { image: r.secure_url, imagePublicId: r.public_id };
  }
  const banner = await Banner.create({ ...req.body, ...imageData });
  return created(res, banner);
}));

bannerRouter.put('/:id', authenticate, authorize('super_admin', 'admin'), uploadImage('image'), handleUploadError, asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const r = await uploadToCloudinary(req.file.buffer, 'united-cleaning/banners');
    imageData = { image: r.secure_url, imagePublicId: r.public_id };
  }
  const banner = await Banner.findByIdAndUpdate(req.params.id, { ...req.body, ...imageData }, { new: true });
  if (!banner) return notFound(res, 'Banner not found');
  return success(res, banner);
}));

bannerRouter.delete('/:id', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  return success(res, null, 'Banner deleted');
}));

bannerRouter.post('/:id/click', asyncHandler(async (req, res) => {
  await Banner.findByIdAndUpdate(req.params.id, { $inc: { clickCount: 1 } });
  return success(res, null);
}));

// ─── Setting Routes ────────────────────────────────────────────────────────────
const settingRouter = express.Router();

settingRouter.get('/', asyncHandler(async (req, res) => {
  const isAdmin = req.headers.authorization || req.cookies?.accessToken;
  const filter = isAdmin ? {} : { isPublic: true };
  const settings = await Setting.find(filter).lean();
  const map = settings.reduce((acc, s) => { acc[s.key] = s.value; return acc; }, {});
  return success(res, map);
}));

settingRouter.get('/group/:group', asyncHandler(async (req, res) => {
  const settings = await Setting.getGroup(req.params.group);
  return success(res, settings);
}));

settingRouter.put('/:key', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const setting = await Setting.set(req.params.key, req.body.value, req.user._id);
  return success(res, setting, 'Setting updated');
}));

settingRouter.post('/bulk', authenticate, authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const { settings } = req.body;
  const updates = await Promise.all(
    Object.entries(settings).map(([key, value]) => Setting.set(key, value, req.user._id))
  );
  return success(res, updates, 'Settings updated');
}));

// ─── Report Routes ────────────────────────────────────────────────────────────
const reportRouter = express.Router();
const Order = require('../models/Order');

reportRouter.use(authenticate);
reportRouter.use(authorize('super_admin', 'admin'));

reportRouter.get('/revenue', asyncHandler(async (req, res) => {
  const { startDate = new Date(new Date().setDate(1)), endDate = new Date() } = req.query;
  const orderRepo = require('../repositories/OrderRepository');
  const data = await orderRepo.getRevenueStats(new Date(startDate), new Date(endDate));
  return success(res, data);
}));

reportRouter.get('/overview', asyncHandler(async (req, res) => {
  const orderRepo = require('../repositories/OrderRepository');
  const userRepo = require('../repositories/UserRepository');
  const [orderStats, userStats, serviceStats] = await Promise.all([
    orderRepo.getDashboardStats(),
    userRepo.getStats(),
    orderRepo.getOrdersByServiceType(),
  ]);
  return success(res, { orders: orderStats, users: userStats, serviceDistribution: serviceStats });
}));

// ─── Wallet Routes ────────────────────────────────────────────────────────────
const walletRouter = express.Router();
const { Wallet, Transaction } = require('../models/Wallet');

walletRouter.use(authenticate);

walletRouter.get('/', asyncHandler(async (req, res) => {
  const wallet = await Wallet.findOne({ user: req.user._id }).lean();
  return success(res, wallet);
}));

walletRouter.get('/transactions', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const wallet = await Wallet.findOne({ user: req.user._id });
  if (!wallet) return success(res, []);
  const [data, total] = await Promise.all([
    Transaction.find({ wallet: wallet._id }).sort({ createdAt: -1 }).skip((page-1)*limit).limit(parseInt(limit)).lean(),
    Transaction.countDocuments({ wallet: wallet._id }),
  ]);
  return paginated(res, { data, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}));

// ─── Chat Routes ─────────────────────────────────────────────────────────────
const chatRouter = express.Router();
const { Chat, Message } = require('../models/Chat');

chatRouter.use(authenticate);

chatRouter.post('/', asyncHandler(async (req, res) => {
  const { type = 'support', orderId } = req.body;
  
  if (type === 'order_chat') {
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required for order_chat' });
    }
    
    let chat = await Chat.findOne({ type: 'order_chat', order: orderId, participants: req.user._id });
    if (!chat) {
      const Order = require('../models/Order');
      const orderDoc = await Order.findById(orderId);
      if (!orderDoc) {
        return res.status(404).json({ success: false, message: 'Order not found' });
      }
      
      const participants = [req.user._id];
      if (orderDoc.employee) {
        participants.push(orderDoc.employee);
      }
      
      chat = await Chat.create({
        type: 'order_chat',
        order: orderId,
        participants,
      });
    }
    return success(res, chat);
  } else {
    let chat = await Chat.findOne({ type: 'support', participants: req.user._id });
    if (!chat) {
      chat = await Chat.create({
        type: 'support',
        participants: [req.user._id],
      });
    }
    return success(res, chat);
  }
}));

chatRouter.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') {
    filter.participants = req.user._id;
  }
  const chats = await Chat.find(filter)
    .populate('participants', 'name avatar role')
    .populate('lastMessage')
    .sort({ lastMessageAt: -1 })
    .lean();
  return success(res, chats);
}));

chatRouter.get('/:chatId/messages', asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const [data, total] = await Promise.all([
    Message.find({ chat: req.params.chatId, deletedAt: null })
      .populate('sender', 'name avatar role')
      .sort({ createdAt: -1 })
      .skip((page-1)*limit)
      .limit(parseInt(limit))
      .lean(),
    Message.countDocuments({ chat: req.params.chatId, deletedAt: null }),
  ]);
  return paginated(res, { data: data.reverse(), pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}));

chatRouter.post('/:chatId/messages', asyncHandler(async (req, res) => {
  const msg = await Message.create({
    chat: req.params.chatId,
    sender: req.user._id,
    senderRole: req.user.role,
    content: req.body.content,
    type: req.body.type || 'text',
  });
  const chat = await Chat.findByIdAndUpdate(req.params.chatId, {
    lastMessage: msg._id,
    lastMessageAt: new Date(),
  }, { new: true });
  
  const io = require('../sockets').getIo();
  if (io) {
    // Broadcast to the chat room
    io.to(`chat_${req.params.chatId}`).emit('new_message', msg);
    
    // Broadcast system notification
    const notificationPayload = {
      title: req.user.role === 'customer' ? 'رسالة جديدة من عميل' : 'رسالة جديدة من الدعم',
      body: msg.content,
      type: 'chat',
      data: { chatId: chat._id },
    };
    
    if (req.user.role === 'customer') {
      // Notify admins
      io.to('admins').emit('notification', notificationPayload);
    } else {
      // Notify the customer
      chat.participants.forEach(p => {
        if (p.toString() !== req.user._id.toString()) {
          io.to(`user_${p.toString()}`).emit('notification', notificationPayload);
        }
      });
    }
  }
  return created(res, msg);
}));

module.exports = { bannerRouter, settingRouter, reportRouter, walletRouter, chatRouter };
