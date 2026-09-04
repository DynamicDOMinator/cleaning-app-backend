const authService = require('../services/AuthService');
const { success, created, unauthorized } = require('../utils/response');
const { setAuthCookies, clearAuthCookies } = require('../utils/tokens');
const asyncHandler = require('../utils/asyncHandler');

/**
 * POST /api/v1/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return created(res, result, 'Registration successful');
});

/**
 * POST /api/v1/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { identifier, password, fcmToken } = req.body;
  const result = await authService.login(identifier, password, fcmToken);
  setAuthCookies(res, result.accessToken, result.refreshToken);
  return success(res, result, 'Login successful');
});

/**
 * POST /api/v1/auth/refresh
 */
const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.headers['x-refresh-token'] || req.body?.refreshToken;
  const tokens = await authService.refreshToken(refreshToken);
  setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
  return success(res, tokens, 'Token refreshed');
});

/**
 * POST /api/v1/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken || req.headers['x-refresh-token'];
  await authService.logout(req.user._id, refreshToken);
  clearAuthCookies(res);
  return success(res, null, 'Logged out successfully');
});

/**
 * POST /api/v1/auth/send-otp
 */
const sendOTP = asyncHandler(async (req, res) => {
  const result = await authService.sendOTP(req.body.identifier, req.body.type);
  return success(res, result, 'OTP sent');
});

/**
 * POST /api/v1/auth/verify-otp
 */
const verifyOTP = asyncHandler(async (req, res) => {
  await authService.verifyOTP(req.body.userId, req.body.otp);
  return success(res, null, 'OTP verified successfully');
});

/**
 * POST /api/v1/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  return success(res, null, 'If this email exists, a reset code was sent');
});

/**
 * POST /api/v1/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
  return success(res, null, 'Password reset successfully');
});

/**
 * GET /api/v1/auth/me
 */
const getMe = asyncHandler(async (req, res) => {
  return success(res, req.user, 'Profile fetched');
});

module.exports = { register, login, refresh, logout, sendOTP, verifyOTP, forgotPassword, resetPassword, getMe };
