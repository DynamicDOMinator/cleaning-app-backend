const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    label: { type: String, trim: true, default: 'Home' },     // Home, Office, Other
    labelAr: { type: String, trim: true, default: 'البيت' },
    buildingName: { type: String, trim: true },
    street: { type: String, required: true, trim: true },
    district: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    country: { type: String, default: 'SA' },
    postalCode: { type: String, trim: true },
    floor: { type: String, trim: true },
    apartment: { type: String, trim: true },
    additionalInfo: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
    },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

addressSchema.index({ user: 1 });
addressSchema.index({ location: '2dsphere' });

// Only one default per user
addressSchema.pre('save', async function (next) {
  if (this.isDefault) {
    await this.constructor.updateMany(
      { user: this.user, _id: { $ne: this._id } },
      { $set: { isDefault: false } }
    );
  }
  next();
});

module.exports = mongoose.model('Address', addressSchema);
