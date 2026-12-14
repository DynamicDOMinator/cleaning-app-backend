const mongoose = require('mongoose');

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, required: true },
    type: { type: String, enum: ['string', 'number', 'boolean', 'json', 'array'], default: 'string' },
    group: { type: String, default: 'general' },
    label: { type: String },
    labelAr: { type: String },
    description: { type: String },
    isPublic: { type: Boolean, default: false }, // Exposed to frontend
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

settingSchema.index({ key: 1 });
settingSchema.index({ group: 1 });

// Static getter
settingSchema.statics.get = async function (key, defaultValue = null) {
  const setting = await this.findOne({ key });
  return setting ? setting.value : defaultValue;
};

const PUBLIC_SETTING_KEYS = new Set([
  'referral_bonus',
  'wallet_topup_min',
  'support_phone',
  'support_email',
  'play_store_url',
  'app_store_url',
  'app_version_android',
  'app_version_ios',
  'instapay_number',
  'broadcast_notifications',
  'terms_and_conditions',
  'privacy_policy',
]);

// Static setter
settingSchema.statics.set = async function (key, value, updatedBy = null) {
  const updateFields = { value, updatedBy };
  if (PUBLIC_SETTING_KEYS.has(key)) {
    updateFields.isPublic = true;
  }
  return this.findOneAndUpdate(
    { key },
    { $set: updateFields },
    { upsert: true, new: true }
  );
};

// Bulk get
settingSchema.statics.getGroup = async function (group) {
  const settings = await this.find({ group });
  return settings.reduce((acc, s) => { acc[s.key] = s.value; return acc; }, {});
};

module.exports = mongoose.model('Setting', settingSchema);
