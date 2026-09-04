const express = require('express');
const router = express.Router();
const userRepository = require('../repositories/UserRepository');
const Address = require('../models/Address');
const { uploadToCloudinary } = require('../config/cloudinary');
const { uploadImage, handleUploadError } = require('../middlewares/upload.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { success, paginated, notFound, created } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticate);

// Get all users (admin)
router.get('/', authorize('super_admin', 'admin', 'call_center'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
    { phone: { $regex: search, $options: 'i' } },
  ];
  const result = await userRepository.findAll(filter, { page, limit });
  return paginated(res, result);
}));

// Get user by ID
router.get('/:id', asyncHandler(async (req, res) => {
  const user = await userRepository.findById(req.params.id, {
    select: '-password -refreshTokens -otp',
  });
  if (!user) return notFound(res, 'User not found');
  return success(res, user);
}));

// Update profile
router.patch('/profile', asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'nameAr', 'phone', 'email', 'language', 'theme', 'notificationsEnabled', 'notificationPreferences'];
  const updateData = {};
  allowedFields.forEach(f => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });
  
  if (updateData.phone) {
    const existing = await userRepository.findByPhone(updateData.phone);
    if (existing && existing._id.toString() !== req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'رقم الهاتف مستخدم بالفعل بحساب آخر' });
    }
  }

  if (updateData.email) {
    const existing = await userRepository.findByEmail(updateData.email);
    if (existing && existing._id.toString() !== req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'البريد الإلكتروني مستخدم بالفعل بحساب آخر' });
    }
  }

  const user = await userRepository.updateById(req.user._id, updateData);
  return success(res, user, 'تم تحديث البيانات بنجاح');
}));

// Change password
router.post('/change-password', asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ success: false, message: 'يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف' });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) return notFound(res, 'المستخدم غير موجود');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({ success: false, message: 'كلمة المرور الحالية غير صحيحة' });
  }

  user.password = newPassword;
  await user.save();

  return success(res, null, 'تم تغيير كلمة المرور بنجاح');
}));

// Delete account (App Store guideline compliance)
router.delete('/account', asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) return notFound(res, 'المستخدم غير موجود');

  await user.softDelete();
  await Address.deleteMany({ user: req.user._id });

  return success(res, null, 'تم حذف الحساب بنجاح');
}));

// Upload avatar
router.post('/avatar', uploadImage('avatar'), handleUploadError, asyncHandler(async (req, res) => {
  if (!req.file) return notFound(res, 'No file uploaded');
  const result = await uploadToCloudinary(req.file.buffer, 'united-cleaning/avatars');
  const user = await userRepository.updateById(req.user._id, {
    avatar: result.secure_url,
    avatarPublicId: result.public_id,
  });
  return success(res, user, 'Avatar uploaded');
}));

// Update FCM token
router.post('/fcm-token', asyncHandler(async (req, res) => {
  const { token } = req.body;
  await userRepository.addFcmToken(req.user._id, token);
  return success(res, null, 'FCM token updated');
}));

// Get user stats (admin)
router.get('/stats/overview', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const stats = await userRepository.getStats();
  return success(res, stats);
}));

// ─── Addresses ────────────────────────────────────────────────────────────────
router.get('/addresses/list', asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 }).lean();
  return success(res, addresses);
}));

router.post('/addresses', asyncHandler(async (req, res) => {
  // If first address, make it default automatically
  const count = await Address.countDocuments({ user: req.user._id });
  const isDefault = count === 0 || req.body.isDefault === true;
  const address = await Address.create({ ...req.body, user: req.user._id, isDefault });
  return created(res, address);
}));

router.put('/addresses/:id', asyncHandler(async (req, res) => {
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    req.body,
    { new: true }
  );
  if (!address) return notFound(res, 'Address not found');
  return success(res, address);
}));

router.patch('/addresses/:id/default', asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) return notFound(res, 'العنوان غير موجود');

  address.isDefault = true;
  await address.save();

  await userRepository.updateById(req.user._id, { defaultAddress: address._id });

  return success(res, address, 'تم تعيين العنوان كافتراضي');
}));

router.delete('/addresses/:id', asyncHandler(async (req, res) => {
  await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  return success(res, null, 'Address deleted');
}));

// Toggle user block (admin)
router.patch('/:id/block', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const user = await userRepository.findById(req.params.id, { lean: false });
  if (!user) return notFound(res, 'User not found');
  const updated = await userRepository.updateById(req.params.id, { isBlocked: !user.isBlocked });
  return success(res, updated, 'User block status updated');
}));

module.exports = router;
