const mongoose = require('mongoose');

const ORDER_STATUSES = [
  'pending', 'confirmed', 'assigned', 'on_the_way', 'started', 'completed', 'cancelled', 'refunded'
];

const PAYMENT_METHODS = ['cash', 'card', 'apple_pay', 'google_pay', 'wallet', 'instapay'];
const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'partial_refund'];

const orderItemSchema = new mongoose.Schema({
  service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  serviceName: { type: String, required: true },
  serviceNameAr: { type: String },
  serviceType: { type: String },

  // Configured options chosen by customer
  options: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Rooms and Area details
  rooms: [{
    key: { type: String },
    label: { type: String },
    labelAr: { type: String },
    count: { type: Number, default: 1 },
    price: { type: Number, default: 0 }
  }],
  areaDetails: {
    key: { type: String },
    label: { type: String },
    labelAr: { type: String },
    price: { type: Number, default: 0 },
    areaSqm: { type: Number }
  },

  quantity: { type: Number, default: 1 },
  unitPrice: { type: Number, required: true },
  totalPrice: { type: Number, required: true },

  // For area-based services
  width: { type: Number },
  length: { type: Number },
  area: { type: Number },
  totalMeters: { type: Number },

  notes: { type: String },
}, { _id: true });

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, enum: ORDER_STATUSES },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedAt: { type: Date, default: Date.now },
  note: { type: String },
}, { _id: false });

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    address: { type: mongoose.Schema.Types.ObjectId, ref: 'Address', required: true },
    addressSnapshot: { type: mongoose.Schema.Types.Mixed }, // Snapshot at order time

    items: [orderItemSchema],

    // Scheduling
    scheduledDate: { type: Date, required: true },
    scheduledTime: { type: String, required: true },
    isSameDay: { type: Boolean, default: false },
    isRecurring: { type: Boolean, default: false },
    subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription', default: null },

    // Status
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    statusHistory: [statusHistorySchema],
    cancelReason: { type: String },
    cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Pricing breakdown
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: { type: String },
    couponDiscount: { type: Number, default: 0 },
    sameDayFee: { type: Number, default: 0 },
    urgentFee: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 15 },
    taxAmount: { type: Number, default: 0 },
    total: { type: Number, required: true },

    // Payment
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: 'cash' },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
    paidAt: { type: Date },
    transactionId: { type: String },
    invoiceUrl: { type: String },
    instapayReceipt: { type: String }, // Base64 or Cloudinary URL for Instapay

    // Job completion
    startedAt: { type: Date },
    completedAt: { type: Date },
    employeeNotes: { type: String },
    beforeImages: [{ url: String, publicId: String }],
    afterImages: [{ url: String, publicId: String }],
    customerSignature: { type: String }, // Base64 or Cloudinary URL
    completionOtp: { type: String, select: false },
    completionOtpExpires: { type: Date, select: false },
    isOtpVerified: { type: Boolean, default: false },

    // Rating
    rating: { type: Number, min: 1, max: 5, default: null },
    review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', default: null },

    // Refund
    refundAmount: { type: Number, default: 0 },
    refundReason: { type: String },
    refundedAt: { type: Date },

    // Notes
    customerNotes: { type: String },
    internalNotes: { type: String },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

orderSchema.index({ customer: 1, status: 1 });
orderSchema.index({ employee: 1, status: 1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ scheduledDate: 1, status: 1 });
orderSchema.index({ createdAt: -1 });

// Generate order number
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await this.constructor.countDocuments();
    const timestamp = Date.now().toString(36).toUpperCase();
    this.orderNumber = `UC-${timestamp}-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

// Auto push status history
orderSchema.pre('save', function (next) {
  if (this.isModified('status')) {
    this.statusHistory.push({ status: this.status, changedAt: new Date() });
  }
  next();
});

// Duration virtual
orderSchema.virtual('durationMinutes').get(function () {
  if (this.startedAt && this.completedAt) {
    return Math.round((this.completedAt - this.startedAt) / 60000);
  }
  return null;
});

module.exports = mongoose.model('Order', orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
