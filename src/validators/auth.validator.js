const Joi = require('joi');

const register = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[+]?[\d\s\-()]{8,20}$/).required(),
  password: Joi.string().min(8).max(72).required(),
  referralCode: Joi.string().max(10).optional(),
  language: Joi.string().valid('ar', 'en').default('ar'),
});

const login = Joi.object({
  identifier: Joi.string().required(), // email or phone
  password: Joi.string().required(),
  fcmToken: Joi.string().optional(),
});

const refreshToken = Joi.object({
  refreshToken: Joi.string().optional(),
});

const sendOTP = Joi.object({
  identifier: Joi.string().required(),
  type: Joi.string().valid('register', 'login', 'reset_password', 'verify_email').default('verify_email'),
});

const verifyOTP = Joi.object({
  userId: Joi.string().required(),
  otp: Joi.string().length(6).required(),
});

const forgotPassword = Joi.object({
  email: Joi.string().email().required(),
});

const resetPassword = Joi.object({
  email: Joi.string().email().required(),
  otp: Joi.string().length(6).required(),
  newPassword: Joi.string().min(8).max(72).required(),
});

const changePassword = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(72).required(),
});

module.exports = { register, login, refreshToken, sendOTP, verifyOTP, forgotPassword, resetPassword, changePassword };
