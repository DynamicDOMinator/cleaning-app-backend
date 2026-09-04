const express = require('express');
const router = express.Router();
const packageController = require('../controllers/PackageController');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');

// Public route to get active packages
router.get('/', packageController.getAll);
router.get('/:id', packageController.getById);

// Admin only routes
router.use(authenticate);
router.use(authorize('super_admin', 'admin'));
router.post('/', packageController.create);
router.put('/:id', packageController.update);
router.delete('/:id', packageController.delete);

module.exports = router;
