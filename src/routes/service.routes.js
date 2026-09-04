const express = require('express');
const router = express.Router();
const ServiceController = require('../controllers/ServiceController');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { uploadImage, handleUploadError } = require('../middlewares/upload.middleware');

// ─── Categories ───────────────────────────────────────────────────────────────
router.get('/categories', ServiceController.getCategories);
router.post('/categories', authenticate, authorize('super_admin', 'admin'), uploadImage('icon'), handleUploadError, ServiceController.createCategory);
router.put('/categories/:id', authenticate, authorize('super_admin', 'admin'), uploadImage('icon'), handleUploadError, ServiceController.updateCategory);
router.delete('/categories/:id', authenticate, authorize('super_admin', 'admin'), ServiceController.deleteCategory);

// ─── Services ─────────────────────────────────────────────────────────────────
router.get('/', ServiceController.getServices);
router.get('/featured', ServiceController.getFeaturedServices);
router.get('/:id', ServiceController.getService);
router.post('/', authenticate, authorize('super_admin', 'admin'), uploadImage('image'), handleUploadError, ServiceController.createService);
router.put('/:id', authenticate, authorize('super_admin', 'admin'), uploadImage('image'), handleUploadError, ServiceController.updateService);
router.delete('/:id', authenticate, authorize('super_admin', 'admin'), ServiceController.deleteService);

module.exports = router;
