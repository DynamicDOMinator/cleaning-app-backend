const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const userRepository = require('../repositories/UserRepository');
const { sendMulticastNotification } = require('../utils/fcm');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { success, paginated, created } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticate);

// Get my notifications
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, isRead } = req.query;
  const filter = { recipient: req.user._id };
  if (isRead !== undefined) filter.isRead = isRead === 'true';

  const [data, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page-1)*limit).limit(parseInt(limit)).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);
  return paginated(res, { data, pagination: { page: parseInt(page), limit: parseInt(limit), total } }, `${unreadCount} unread`);
}));

// Mark as read
router.patch('/:id/read', asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true, readAt: new Date() }
  );
  return success(res, null, 'Marked as read');
}));

// Mark all as read
router.patch('/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  return success(res, null, 'All marked as read');
}));

// Send push notification (admin)
router.post('/push', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const { title, body, titleAr, bodyAr, targetRole, data: extraData } = req.body;

  const filter = {};
  if (targetRole) filter.role = targetRole;
  const users = await userRepository.findAll(filter, { limit: 1000, select: 'fcmTokens' });

  const tokens = users.data.flatMap(u => u.fcmTokens || []).filter(Boolean);

  if (tokens.length) {
    await sendMulticastNotification({ tokens, title, body, data: extraData || {} });
  }

  // Store in DB
  if (targetRole) {
    const userIds = users.data.map(u => u._id);
    await Notification.insertMany(userIds.map(uid => ({
      recipient: uid,
      type: 'system',
      title,
      titleAr,
      body,
      bodyAr,
      isSentPush: true,
      pushSentAt: new Date(),
    })));
  }

  return success(res, { tokenCount: tokens.length }, `Push sent to ${tokens.length} devices`);
}));

module.exports = router;
