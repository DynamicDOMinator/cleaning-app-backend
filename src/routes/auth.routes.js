const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const validators = require('../validators/auth.validator');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Authentication endpoints
 */

// Public routes
router.post('/register', validate(validators.register), AuthController.register);
router.post('/login', validate(validators.login), AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/send-otp', validate(validators.sendOTP), AuthController.sendOTP);
router.post('/verify-otp', validate(validators.verifyOTP), AuthController.verifyOTP);
router.post('/forgot-password', validate(validators.forgotPassword), AuthController.forgotPassword);
router.post('/reset-password', validate(validators.resetPassword), AuthController.resetPassword);

// Protected routes
router.use(authenticate);
router.post('/logout', AuthController.logout);
router.get('/me', AuthController.getMe);

module.exports = router;
