const mongoose = require('mongoose');

const contractRequestSchema = new mongoose.Schema(
  {
    contractType: {
      type: String,
      enum: ['government', 'compound', 'commercial'],
      required: true,
      default: 'government',
    },
    organizationName: {
      type: String,
      required: true,
      trim: true,
    },
    contactPerson: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
    },
    city: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    scopeArea: {
      type: String,
      trim: true,
    },
    servicesRequired: [
      {
        type: String,
      },
    ],
    duration: {
      type: String,
      default: '1_year',
    },
    startDate: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'contacted', 'proposal_sent', 'accepted', 'rejected'],
      default: 'pending',
    },
    adminNotes: {
      type: String,
      trim: true,
    },
    replyMessage: {
      type: String,
      trim: true,
    },
    repliedAt: {
      type: Date,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

// Index for search & filtering
contractRequestSchema.index({ organizationName: 'text', contactPerson: 'text', phone: 'text' });
contractRequestSchema.index({ contractType: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('ContractRequest', contractRequestSchema);
