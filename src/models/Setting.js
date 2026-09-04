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

// Static setter
settingSchema.statics.set = async function (key, value, updatedBy = null) {
  return this.findOneAndUpdate(
    { key },
    { $set: { value, updatedBy } },
    { upsert: true, new: true }
  );
};

// Bulk get
settingSchema.statics.getGroup = async function (group) {
  const settings = await this.find({ group });
  return settings.reduce((acc, s) => { acc[s.key] = s.value; return acc; }, {});
};

module.exports = mongoose.model('Setting', settingSchema);
