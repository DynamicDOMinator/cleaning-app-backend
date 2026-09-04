const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

/**
 * Generate access token
 */
const generateAccessToken = (payload, customExpiry = null) => {
  const isAdmin = ['super_admin', 'admin', 'call_center', 'supervisor'].includes(payload?.role);
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: customExpiry || (isAdmin ? '30d' : (process.env.JWT_EXPIRES_IN || '15m')),
    issuer: 'united-cleaning',
    audience: 'united-cleaning-api',
  });
};

/**
 * Generate refresh token (long-lived / never-ending for admin)
 */
const generateRefreshToken = (payload, customExpiry = null) => {
  const isAdmin = ['super_admin', 'admin', 'call_center', 'supervisor'].includes(payload?.role);
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: customExpiry || (isAdmin ? '3650d' : (process.env.JWT_REFRESH_EXPIRES_IN || '90d')), // 10 years for admin
    issuer: 'united-cleaning',
    audience: 'united-cleaning-api',
  });
};

/**
 * Verify access token
 */
const verifyAccessToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET, {
    issuer: 'united-cleaning',
    audience: 'united-cleaning-api',
  });
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
    issuer: 'united-cleaning',
    audience: 'united-cleaning-api',
  });
};

/**
 * Hash a token for safe storage
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

/**
 * Generate a secure random OTP
 */
const generateOTP = (length = 6) => {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    otp += digits[Math.floor(Math.random() * 10)];
  }
  return otp;
};

/**
 * Generate token pair (access + refresh)
 */
const generateTokenPair = (userId, role) => {
  const payload = { id: userId, role };
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
};

/**
 * Set auth cookies
 */
const setAuthCookies = (res, accessToken, refreshToken) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    path: '/api/v1/auth/refresh',
  });
};

/**
 * Clear auth cookies
 */
const clearAuthCookies = (res) => {
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken', { path: '/api/v1/auth/refresh' });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  generateOTP,
  generateTokenPair,
  setAuthCookies,
  clearAuthCookies,
};
