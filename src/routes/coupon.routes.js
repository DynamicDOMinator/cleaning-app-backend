const express = require('express');
const router = express.Router();
const Coupon = require('../models/Coupon');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { success, created, paginated, notFound, badRequest } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

router.use(authenticate);

// Validate coupon
router.post('/validate', asyncHandler(async (req, res) => {
  const { code, orderAmount, serviceIds } = req.body;
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon) return notFound(res, 'Coupon not found');
  const validity = coupon.isValid(req.user._id, orderAmount);
  if (!validity.valid) return badRequest(res, validity.message);
  const discount = coupon.calculateDiscount(orderAmount);
  return success(res, { coupon, discount, finalAmount: orderAmount - discount });
}));

// Get all coupons (admin)
router.get('/', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, isActive } = req.query;
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  const [data, total] = await Promise.all([
    Coupon.find(filter).sort({ createdAt: -1 }).skip((page-1)*limit).limit(parseInt(limit)).lean(),
    Coupon.countDocuments(filter),
  ]);
  return paginated(res, { data, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}));

// Create coupon
router.post('/', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  return created(res, coupon);
}));

// Update coupon
router.put('/:id', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!coupon) return notFound(res, 'Coupon not found');
  return success(res, coupon);
}));

// Delete coupon
router.delete('/:id', authorize('super_admin', 'admin'), asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  return success(res, null, 'Coupon deleted');
}));

module.exports = router;
