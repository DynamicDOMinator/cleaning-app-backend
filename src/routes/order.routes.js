const express = require('express');
const router = express.Router();
const OrderController = require('../controllers/OrderController');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { validate } = require('../middlewares/validate.middleware');
const { uploadImages, handleUploadError } = require('../middlewares/upload.middleware');
const validators = require('../validators/order.validator');

router.use(authenticate);

// Customer
router.post('/', authorize('customer'), validate(validators.createOrder), OrderController.createOrder);
router.post('/calculate', authorize('customer'), OrderController.calculatePrice);

// Shared
router.get('/', OrderController.getOrders);
router.get('/stats', authorize('super_admin', 'admin'), OrderController.getDashboardStats);
router.get('/today', authorize('employee'), OrderController.getTodayOrders);
router.get('/:id', OrderController.getOrder);

// Order Status update (Admin, Employee, Customer)
router.patch('/:id/status', authorize('super_admin', 'admin', 'call_center', 'supervisor', 'employee', 'customer'), validate(validators.updateStatus), OrderController.updateStatus);

// Employee
router.post('/:id/otp', authorize('employee'), OrderController.generateCompletionOTP);
router.post('/:id/complete', authorize('employee'), validate(validators.completeOrder), OrderController.completeOrder);
router.post('/:id/images', authorize('employee'), uploadImages('images', 10), handleUploadError, OrderController.uploadImages);

module.exports = router;
