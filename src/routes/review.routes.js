const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const { success, created, badRequest } = require('../utils/response');
const { authenticate } = require('../middlewares/auth.middleware');
const asyncHandler = require('../utils/asyncHandler');

// Get all approved reviews for app display
router.get('/', asyncHandler(async (req, res) => {
  const { serviceId, limit = 10, all } = req.query;
  const filter = {};
  
  if (all !== 'true') {
    filter.isApproved = true;
    filter.isHidden = false;
  }
  
  if (serviceId) filter.service = serviceId;

  const reviews = await Review.find(filter)
    .populate('customer', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .lean();

  return success(res, reviews);
}));

// Submit a new generic or service-specific review
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { rating, comment, service } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    return badRequest(res, 'Rating must be between 1 and 5');
  }

  const review = await Review.create({
    customer: req.user._id,
    service: service || undefined,
    rating,
    comment,
    isApproved: true // Auto approve generic ones for now
  });

  return created(res, review, 'Review submitted successfully');
}));

// Admin routes
router.use(authenticate);
const { authorize } = require('../middlewares/rbac.middleware');
router.use(authorize('super_admin', 'admin'));

router.delete('/:id', asyncHandler(async (req, res) => {
  await Review.findByIdAndDelete(req.params.id);
  return success(res, null, 'Review deleted');
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, req.body, { new: true });
  return success(res, review, 'Review updated');
}));

module.exports = router;
