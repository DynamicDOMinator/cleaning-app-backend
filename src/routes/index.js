const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const orderRoutes = require('./order.routes');
const serviceRoutes = require('./service.routes');
const userRoutes = require('./user.routes');
const employeeRoutes = require('./employee.routes');
const couponRoutes = require('./coupon.routes');
const notificationRoutes = require('./notification.routes');
const reportRoutes = require('./report.routes');
const bannerRoutes = require('./banner.routes');
const settingRoutes = require('./setting.routes');
const walletRoutes = require('./wallet.routes');
const chatRoutes = require('./chat.routes');

const packageRoutes = require('./package.routes');
const reviewRoutes = require('./review.routes');
const contractRoutes = require('./contract.routes');

router.use('/auth', authRoutes);
router.use('/orders', orderRoutes);
router.use('/services', serviceRoutes);
router.use('/packages', packageRoutes);
router.use('/reviews', reviewRoutes);
router.use('/contracts', contractRoutes);
router.use('/users', userRoutes);
router.use('/employees', employeeRoutes);
router.use('/coupons', couponRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);
router.use('/banners', bannerRoutes);
router.use('/settings', settingRoutes);
router.use('/wallet', walletRoutes);
router.use('/chat', chatRoutes);

module.exports = router;
