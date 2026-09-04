const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, default: 'Banner' },
    titleAr: { type: String },
    subtitle: { type: String },
    subtitleAr: { type: String },
    image: { type: String, required: true },
    imagePublicId: { type: String },
    mobileImage: { type: String },
    mobileImagePublicId: { type: String },
    linkType: { type: String, enum: ['service', 'category', 'screen', 'url', 'none'], default: 'none' },
    linkValue: { type: String },
    buttonText: { type: String },
    buttonTextAr: { type: String },
    backgroundColor: { type: String },
    textColor: { type: String },
    isActive: { type: Boolean, default: true },
    targetAudience: { type: String, enum: ['all', 'customer', 'employee'], default: 'all' },
    sortOrder: { type: Number, default: 0 },
    startDate: { type: Date },
    endDate: { type: Date },
    viewCount: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

bannerSchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('Banner', bannerSchema);
