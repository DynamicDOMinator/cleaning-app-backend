const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    plan: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
    status: { type: String, enum: ['active', 'paused', 'cancelled', 'expired'], default: 'active' },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    nextServiceDate: { type: Date },

    totalVisits: { type: Number, default: 0 },
    usedVisits: { type: Number, default: 0 },
    remainingVisits: { type: Number, default: 0 },

    preferredDays: [{ type: String, enum: ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] }],
    preferredTime: { type: String },
    address: { type: mongoose.Schema.Types.ObjectId, ref: 'Address' },

    pricePerVisit: { type: Number, required: true },
    totalPrice: { type: Number, required: true },

    autoRenew: { type: Boolean, default: false },
    orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    notes: { type: String },
  },
  { timestamps: true }
);

subscriptionSchema.index({ customer: 1, status: 1 });
subscriptionSchema.index({ nextServiceDate: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
