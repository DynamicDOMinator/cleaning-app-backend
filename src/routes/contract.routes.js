const express = require('express');
const router = express.Router();
const ContractRequestController = require('../controllers/ContractRequestController');
const { authenticate, optionalAuth } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');

// Public / Authenticated: Submit a contract request form
router.post('/', optionalAuth, ContractRequestController.createContractRequest);

// Admin: View all contract requests with filters and stats
router.get('/', authenticate, authorize('super_admin', 'admin'), ContractRequestController.getContractRequests);

// Admin: Get single contract request by ID
router.get('/:id', authenticate, authorize('super_admin', 'admin'), ContractRequestController.getContractRequestById);

// Admin: Update status and internal notes
router.patch('/:id/status', authenticate, authorize('super_admin', 'admin'), ContractRequestController.updateContractStatus);

// Admin: Reply / Record contact with client
router.post('/:id/reply', authenticate, authorize('super_admin', 'admin'), ContractRequestController.replyToContract);

// Admin: Delete request
router.delete('/:id', authenticate, authorize('super_admin', 'admin'), ContractRequestController.deleteContractRequest);

module.exports = router;
