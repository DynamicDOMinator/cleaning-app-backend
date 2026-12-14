const mongoose = require('mongoose');

// Flexible pricing schema used for various service types
const pricingOptionSchema = new mongoose.Schema({
  key: { type: String },      // e.g. 'deep_cleaning', 'small_mattress'
  label: { type: String, required: true },
  labelAr: { type: String, required: true },
  category: { type: String }, // e.g. 'kids', 'treatment', 'bottom_wear'
  categoryAr: { type: String }, // e.g. 'الأطفال', 'معالجة للملابس', 'الجزء السفلي'
  subtitle: { type: String },
  subtitleAr: { type: String },
  description: { type: String },
  descriptionAr: { type: String },
  areaSqm: { type: Number },
  icon: { type: String },
  price: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'flat' },    // flat | per_sqm | per_item | per_piece
  includedTasks: [{ type: String }],
  includedTasksAr: [{ type: String }],
  equipmentNotice: { type: String },
  equipmentNoticeAr: { type: String },
}, { _id: false });

const subscriptionTypeSchema = new mongoose.Schema({
  key: { type: String, required: true },
  label: { type: String, required: true },
  labelAr: { type: String, required: true },
  visitsPerMonth: { type: Number, required: true, min: 1 },
  discountPercent: { type: Number, default: 0 },
}, { _id: false });

const serviceSchema = new mongoose.Schema(
  {
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCategory', required: true },
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, required: true, trim: true },
    description: { type: String },
    descriptionAr: { type: String },
    notice: { type: String },
    noticeAr: { type: String },
    includedTasks: [{ type: String }],
    includedTasksAr: [{ type: String }],
    equipmentNotice: { type: String },
    equipmentNoticeAr: { type: String },
    slug: { type: String, unique: true, lowercase: true },
    image: { type: String },
    imagePublicId: { type: String },
    icon: { type: String },

    serviceType: {
      type: String,
      enum: ['home_cleaning', 'furniture_cleaning', 'carpet_cleaning', 'curtain_cleaning', 'car_cleaning', 'laundry', 'daily_help', 'contract_form'],
      required: true,
    },

    // Base pricing
    basePrice: { type: Number, default: 0 },
    priceUnit: { type: String, enum: ['flat', 'per_sqm', 'per_meter', 'per_item', 'per_hour', 'per_piece'], default: 'flat' },

    // Detailed pricing options (used in booking configurator)
    pricingOptions: [pricingOptionSchema],

    // Room options (for home cleaning, e.g. bedrooms, bathrooms, kitchens, etc.)
    roomOptions: [pricingOptionSchema],

    // Area options (for home/apartment spaces, e.g. up to 100 sqm, 100-200 sqm, etc.)
    areaOptions: [pricingOptionSchema],

    // Extra charges
    extraCharges: [pricingOptionSchema],

    // Cleaning type options
    cleaningTypes: [pricingOptionSchema],

    // Subscription packages
    subscriptionTypes: [subscriptionTypeSchema],

    // Vehicle types (for car cleaning)
    vehicleTypes: [pricingOptionSchema],

    // Same day & urgent fees
    sameDayFee: { type: Number, default: 0 },
    sameDayFeePercent: { type: Number, default: 15 },
    sameDayCutoffHour: { type: Number, default: 13 },
    urgentFee: { type: Number, default: 0 },

    // Min / Max order value
    minOrderAmount: { type: Number, default: 0 },
    maxOrderAmount: { type: Number, default: null },

    // Duration estimate (in minutes)
    estimatedDurationMin: { type: Number, default: 60 },

    // Availability
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },

    // Tax
    taxPercent: { type: Number, default: 15 },

    // Contact information (for contract_form / custom services)
    contactPhone: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    contactWhatsapp: { type: String, default: '' },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

serviceSchema.index({ category: 1, isActive: 1 });
serviceSchema.index({ serviceType: 1 });
serviceSchema.index({ isFeatured: 1 });

// Ensure options have valid keys
function ensureOptionKeys(arr, prefix) {
  if (!Array.isArray(arr)) return;
  arr.forEach((item, index) => {
    if (!item.key) {
      const base = item.label || item.labelAr || `${prefix}_${index}`;
      item.key = base.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') || `${prefix}_${index}_${Date.now()}`;
    }
  });
}

serviceSchema.pre('validate', function (next) {
  ensureOptionKeys(this.pricingOptions, 'opt');
  ensureOptionKeys(this.roomOptions, 'room');
  ensureOptionKeys(this.areaOptions, 'area');
  ensureOptionKeys(this.cleaningTypes, 'clean');
  ensureOptionKeys(this.extraCharges, 'extra');
  ensureOptionKeys(this.vehicleTypes, 'veh');
  next();
});

// Auto-generate slug
serviceSchema.pre('save', function (next) {
  if (!this.slug) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  next();
});

module.exports = mongoose.model('Service', serviceSchema);
