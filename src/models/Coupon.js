const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String },
    descriptionAr: { type: String },

    discountType: { type: String, enum: ['percent', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 0 },
    maxDiscountAmount: { type: Number, default: null }, // Cap for percent discounts

    minOrderAmount: { type: Number, default: 0 },
    maxUsageTotal: { type: Number, default: null },       // null = unlimited
    maxUsagePerUser: { type: Number, default: 1 },
    usedCount: { type: Number, default: 0 },

    // Scope
    applicableServices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }], // empty = all
    applicableCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCategory' }],
    applicableUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // empty = all users

    isActive: { type: Boolean, default: true },
    isFirstOrderOnly: { type: Boolean, default: false },
    isReferral: { type: Boolean, default: false },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },

    usageHistory: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
      usedAt: { type: Date, default: Date.now },
      discountApplied: { type: Number },
    }],
  },
  { timestamps: true }
);

couponSchema.index({ code: 1 });
couponSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

// Validate coupon
couponSchema.methods.isValid = function (userId, orderAmount) {
  const now = new Date();
  if (!this.isActive) return { valid: false, message: 'Coupon is not active', messageAr: 'الكوبون غير نشط' };
  if (now < this.startDate) return { valid: false, message: 'Coupon not started yet', messageAr: 'لم يبدأ الكوبون بعد' };
  if (now > this.endDate) return { valid: false, message: 'Coupon expired', messageAr: 'انتهت صلاحية الكوبون' };
  if (this.maxUsageTotal && this.usedCount >= this.maxUsageTotal) return { valid: false, message: 'Coupon limit reached', messageAr: 'تم استنفاذ الكوبون' };
  if (orderAmount < this.minOrderAmount) return { valid: false, message: `Minimum order amount is ${this.minOrderAmount}`, messageAr: `الحد الأدنى للطلب ${this.minOrderAmount}` };
  const userUsage = this.usageHistory.filter(h => h.user.toString() === userId.toString()).length;
  if (userUsage >= this.maxUsagePerUser) return { valid: false, message: 'You have already used this coupon', messageAr: 'لقد استخدمت هذا الكوبون من قبل' };
  return { valid: true };
};

// Calculate discount
couponSchema.methods.calculateDiscount = function (amount) {
  if (this.discountType === 'fixed') return Math.min(this.discountValue, amount);
  const discount = (amount * this.discountValue) / 100;
  return this.maxDiscountAmount ? Math.min(discount, this.maxDiscountAmount) : discount;
};

module.exports = mongoose.model('Coupon', couponSchema);
