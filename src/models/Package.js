const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    nameAr: { type: String, required: true },
    description: { type: String },
    descriptionAr: { type: String },
    icon: { type: String, default: 'Package' }, // Lucide icon name
    
    // The base services this package is tied to
    services: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Service' }],
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    
    visits: { type: Number, required: true, min: 1 },
    visitsDetails: { type: String },
    visitsDetailsAr: { type: String },
    
    price: { type: Number, required: true, min: 0 },
    discountPercent: { type: Number, default: 0 },
    
    // Area-based pricing tiers (e.g. for Home Cleaning monthly packages)
    priceByArea: [
      {
        areaKey: { type: String },
        areaLabel: { type: String },
        areaLabelAr: { type: String },
        price: { type: Number },
      }
    ],
    
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

packageSchema.index({ isActive: 1, sortOrder: 1 });
packageSchema.index({ service: 1 });

module.exports = mongoose.model('Package', packageSchema);
