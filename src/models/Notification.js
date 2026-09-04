const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    type: {
      type: String,
      enum: [
        'order_created', 'order_confirmed', 'order_assigned', 'order_on_the_way',
        'order_started', 'order_completed', 'order_cancelled',
        'payment_received', 'payment_failed', 'refund_processed',
        'new_message', 'review_request', 'coupon', 'system',
        'employee_assigned', 'otp', 'wallet_credit', 'wallet_debit',
        'leave_approved', 'leave_rejected', 'attendance_reminder',
      ],
      required: true,
    },

    title: { type: String, required: true },
    titleAr: { type: String },
    body: { type: String, required: true },
    bodyAr: { type: String },

    data: { type: mongoose.Schema.Types.Mixed, default: {} }, // Extra payload for navigation
    imageUrl: { type: String },

    isRead: { type: Boolean, default: false },
    readAt: { type: Date },

    isSentPush: { type: Boolean, default: false },
    pushSentAt: { type: Date },

    // Reference to related entity
    refModel: { type: String },
    refId: { type: mongoose.Schema.Types.ObjectId },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
