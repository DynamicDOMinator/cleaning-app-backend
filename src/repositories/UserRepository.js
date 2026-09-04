const BaseRepository = require('./BaseRepository');
const User = require('../models/User');

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  async findByEmail(email, includePassword = false) {
    const query = this.model.findOne({ email: email.toLowerCase() });
    if (includePassword) query.select('+password +refreshTokens +otp +otpExpires +otpType');
    return query.lean(false).exec();
  }

  async findByPhone(phone, includePassword = false) {
    const query = this.model.findOne({ phone });
    if (includePassword) query.select('+password +refreshTokens +otp +otpExpires +otpType');
    return query.lean(false).exec();
  }

  async findByEmailOrPhone(identifier) {
    return this.model.findOne({
      $or: [{ email: identifier.toLowerCase() }, { phone: identifier }],
    }).select('+password +refreshTokens').lean(false).exec();
  }

  async findByReferralCode(code) {
    return this.model.findOne({ referralCode: code.toUpperCase() }).exec();
  }

  async findByRole(role, options = {}) {
    return this.findAll({ role }, options);
  }

  async addFcmToken(userId, token) {
    return this.model.findByIdAndUpdate(
      userId,
      { $addToSet: { fcmTokens: token } },
      { new: true }
    );
  }

  async removeFcmToken(userId, token) {
    return this.model.findByIdAndUpdate(
      userId,
      { $pull: { fcmTokens: token } },
      { new: true }
    );
  }

  async addRefreshToken(userId, hashedToken) {
    return this.model.findByIdAndUpdate(
      userId,
      { $push: { refreshTokens: hashedToken } },
      { new: true }
    );
  }

  async removeRefreshToken(userId, hashedToken) {
    return this.model.findByIdAndUpdate(
      userId,
      { $pull: { refreshTokens: hashedToken } },
      { new: true }
    );
  }

  async clearRefreshTokens(userId) {
    return this.model.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
  }

  async getStats() {
    const [total, customers, employees, thisMonth] = await Promise.all([
      this.model.countDocuments(),
      this.model.countDocuments({ role: 'customer' }),
      this.model.countDocuments({ role: 'employee' }),
      this.model.countDocuments({
        createdAt: { $gte: new Date(new Date().setDate(1)) },
        role: 'customer',
      }),
    ]);
    return { total, customers, employees, newThisMonth: thisMonth };
  }
}

module.exports = new UserRepository();
