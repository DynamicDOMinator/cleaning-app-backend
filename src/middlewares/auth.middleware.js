const { verifyAccessToken } = require('../utils/tokens');
const userRepository = require('../repositories/UserRepository');
const AppError = require('../utils/AppError');

/**
 * Protect routes — verify JWT access token
 */
const authenticate = async (req, res, next) => {
  try {
    let token;

    // 1. Check Authorization header
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // 2. Check httpOnly cookie
    else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) return next(new AppError('Authentication required', 401));

    // Verify token
    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (err) {
      if (err.name === 'TokenExpiredError') return next(new AppError('Token expired', 401));
      return next(new AppError('Invalid token', 401));
    }

    // Get user from DB
    const user = await userRepository.findById(decoded.id, {
      select: '-password -refreshTokens -otp -otpExpires',
      lean: true,
    });

    if (!user) return next(new AppError('User no longer exists', 401));
    if (!user.isActive || user.isBlocked) return next(new AppError('Account is inactive or blocked', 403));

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Optional authentication — doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies?.accessToken) {
      token = req.cookies.accessToken;
    }

    if (token) {
      try {
        const decoded = verifyAccessToken(token);
        const user = await userRepository.findById(decoded.id, { lean: true });
        if (user?.isActive && !user.isBlocked) req.user = user;
      } catch { /* ignore */ }
    }
    next();
  } catch {
    next();
  }
};

module.exports = { authenticate, optionalAuth };
