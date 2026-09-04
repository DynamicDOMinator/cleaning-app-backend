const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' }, // Optional for app-level reviews
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Optional
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service' }, // Optional

    rating: { type: Number, required: true, min: 1, max: 5 },
    qualityRating: { type: Number, min: 1, max: 5 },
    punctualityRating: { type: Number, min: 1, max: 5 },
    professionalismRating: { type: Number, min: 1, max: 5 },

    comment: { type: String, trim: true, maxlength: 1000 },
    images: [{ url: String, publicId: String }],

    isApproved: { type: Boolean, default: true },
    isHidden: { type: Boolean, default: false },
    adminReply: { type: String },
    adminReplyAt: { type: Date },
  },
  { timestamps: true }
);

reviewSchema.index({ employee: 1, isApproved: 1 });
reviewSchema.index({ service: 1, isApproved: 1 });
reviewSchema.index({ customer: 1 });

// Update employee average rating after save, if employee exists
reviewSchema.post('save', async function () {
  if (this.employee) {
    const Employee = mongoose.model('Employee');
    const reviews = await this.constructor.aggregate([
      { $match: { employee: this.employee, isApproved: true, isHidden: false } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    if (reviews.length) {
      await Employee.findOneAndUpdate(
        { user: this.employee },
        { averageRating: Math.round(reviews[0].avg * 10) / 10 }
      );
    }
  }
});

module.exports = mongoose.model('Review', reviewSchema);
