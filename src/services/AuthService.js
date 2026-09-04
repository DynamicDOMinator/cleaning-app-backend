const userRepository = require('../repositories/UserRepository');
const { Wallet } = require('../models/Wallet');
const {
  generateTokenPair,
  hashToken,
  verifyRefreshToken,
  generateOTP,
  setAuthCookies,
  clearAuthCookies,
} = require('../utils/tokens');
const { sendOTPEmail, sendWelcomeEmail } = require('../utils/email');
const AppError = require('../utils/AppError');

class AuthService {
  /**
   * Register new customer
   */
  async register(data) {
    const { name, email, phone, password, referralCode, language } = data;

    const [existingEmail, existingPhone] = await Promise.all([
      userRepository.findOne({ email: email.toLowerCase() }),
      userRepository.findOne({ phone }),
    ]);

    if (existingEmail) throw new AppError('Email already registered', 409);
    if (existingPhone) throw new AppError('Phone number already registered', 409);

    let referredBy = null;
    if (referralCode) {
      const referrer = await userRepository.findByReferralCode(referralCode);
      if (referrer) referredBy = referrer._id;
    }

    const user = await userRepository.create({
      name,
      email,
      phone,
      password,
      role: 'customer',
      language: language || 'ar',
      referredBy,
    });

    // Create wallet for customer
    await Wallet.create({ user: user._id });

    // Send welcome email
    sendWelcomeEmail(email, name).catch(() => {});

    // Update referrer count
    if (referredBy) {
      await userRepository.updateById(referredBy, { $inc: { referralCount: 1 } });
    }

    const tokens = generateTokenPair(user._id, user.role);
    const hashedRefresh = hashToken(tokens.refreshToken);
    await userRepository.addRefreshToken(user._id, hashedRefresh);

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshTokens;

    return { user: userObj, ...tokens };
  }

  /**
   * Login with email/phone + password
   */
  async login(identifier, password, fcmToken = null) {
    const user = await userRepository.findByEmailOrPhone(identifier);
    if (!user) throw new AppError('Invalid credentials', 401);
    if (!user.isActive || user.isBlocked) throw new AppError('Account is blocked or inactive', 403);

    const isValid = await user.comparePassword(password);
    if (!isValid) throw new AppError('Invalid credentials', 401);

    // Update last login & FCM token
    const updateData = { lastLoginAt: new Date() };
    if (fcmToken) updateData.$addToSet = { fcmTokens: fcmToken };
    await userRepository.updateById(user._id, updateData);

    const tokens = generateTokenPair(user._id, user.role);
    const hashedRefresh = hashToken(tokens.refreshToken);
    await userRepository.addRefreshToken(user._id, hashedRefresh);

    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshTokens;

    return { user: userObj, ...tokens };
  }

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken) {
    if (!refreshToken) throw new AppError('Refresh token required', 401);

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError('Invalid or expired refresh token', 401);
    }

    const user = await userRepository.findById(decoded.id, { select: '+refreshTokens', lean: false });
    if (!user) throw new AppError('User not found', 401);

    const isAdmin = ['super_admin', 'admin', 'call_center', 'supervisor'].includes(user.role);
    const hashedToken = hashToken(refreshToken);
    
    if (!isAdmin) {
      if (!user.refreshTokens || !user.refreshTokens.includes(hashedToken)) {
        // Token reuse detected — clear all tokens
        await userRepository.clearRefreshTokens(user._id);
        throw new AppError('Token reuse detected. Please login again.', 401);
      }
      // Rotate refresh token for regular customer users
      await userRepository.removeRefreshToken(user._id, hashedToken);
    } else {
      // For admin, keep refresh token active and add new one
      if (user.refreshTokens && user.refreshTokens.includes(hashedToken)) {
        // Optional rotation or keeping token pool fresh
      }
    }

    const tokens = generateTokenPair(user._id, user.role);
    const newHashedRefresh = hashToken(tokens.refreshToken);
    await userRepository.addRefreshToken(user._id, newHashedRefresh);

    return tokens;
  }

  /**
   * Logout
   */
  async logout(userId, refreshToken) {
    if (refreshToken) {
      const hashed = hashToken(refreshToken);
      await userRepository.removeRefreshToken(userId, hashed);
    }
    return true;
  }

  /**
   * Send OTP (phone or email)
   */
  async sendOTP(identifier, type = 'verify_email') {
    const user = await userRepository.findByEmailOrPhone(identifier);
    if (!user) throw new AppError('User not found', 404);

    const otp = generateOTP(6);
    const otpExpires = new Date(Date.now() + parseInt(process.env.OTP_EXPIRES_IN || 600000));

    await userRepository.updateById(user._id, {
      otp: hashToken(otp),
      otpExpires,
      otpType: type,
    });

    if (user.email) {
      await sendOTPEmail(user.email, otp, 'verify').catch(() => {});
    }

    return { message: 'OTP sent successfully', userId: user._id };
  }

  /**
   * Verify OTP
   */
  async verifyOTP(userId, otp) {
    const user = await userRepository.findById(userId, {
      select: '+otp +otpExpires +otpType',
      lean: false,
    });
    if (!user) throw new AppError('User not found', 404);
    if (!user.otp || !user.otpExpires) throw new AppError('No OTP requested', 400);
    if (user.otpExpires < new Date()) throw new AppError('OTP expired', 400);

    const hashedInput = hashToken(otp);
    if (user.otp !== hashedInput) throw new AppError('Invalid OTP', 400);

    await userRepository.updateById(userId, {
      otp: null,
      otpExpires: null,
      isPhoneVerified: true,
      isEmailVerified: true,
    });

    return true;
  }

  /**
   * Forgot password — send reset OTP
   */
  async forgotPassword(email) {
    const user = await userRepository.findByEmail(email);
    if (!user) return; // Silent — don't reveal if email exists

    const otp = generateOTP(6);
    const hashedOtp = hashToken(otp);
    const expires = new Date(Date.now() + 600000);

    await userRepository.updateById(user._id, {
      passwordResetToken: hashedOtp,
      passwordResetExpires: expires,
    });

    await sendOTPEmail(email, otp, 'reset').catch(() => {});
  }

  /**
   * Reset password with OTP
   */
  async resetPassword(email, otp, newPassword) {
    const user = await userRepository.findOne(
      { email: email.toLowerCase() },
      { select: '+passwordResetToken +passwordResetExpires', lean: false }
    );

    if (!user || !user.passwordResetToken) throw new AppError('Invalid reset request', 400);
    if (user.passwordResetExpires < new Date()) throw new AppError('Reset token expired', 400);

    const hashedInput = hashToken(otp);
    if (user.passwordResetToken !== hashedInput) throw new AppError('Invalid OTP', 400);

    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Invalidate all sessions
    await userRepository.clearRefreshTokens(user._id);

    return true;
  }
}

module.exports = new AuthService();
