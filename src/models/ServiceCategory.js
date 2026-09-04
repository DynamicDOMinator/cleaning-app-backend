const mongoose = require('mongoose');

const serviceCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    nameAr: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    descriptionAr: { type: String, trim: true },
    icon: { type: String }, // Cloudinary URL
    iconPublicId: { type: String },
    image: { type: String },
    imagePublicId: { type: String },
    color: { type: String, default: '#1677FF' },
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

serviceCategorySchema.index({ isActive: 1, sortOrder: 1 });

module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);
