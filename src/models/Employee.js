const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    employeeId: { type: String, unique: true },
    supervisor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    // Personal info
    nationalId: { type: String, trim: true },
    nationality: { type: String, trim: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ['male', 'female'] },

    // Employment
    joinDate: { type: Date, default: Date.now },
    contractType: { type: String, enum: ['full_time', 'part_time', 'freelance'], default: 'full_time' },
    department: { type: String, trim: true },
    specializations: [{ type: String }], // service types they can handle

    // Salary
    baseSalary: { type: Number, default: 0 },
    salaryCycle: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'monthly' },
    totalEarnings: { type: Number, default: 0 },
    totalBonuses: { type: Number, default: 0 },
    totalPenalties: { type: Number, default: 0 },

    // Performance
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalJobsCompleted: { type: Number, default: 0 },
    totalJobsCancelled: { type: Number, default: 0 },
    performanceScore: { type: Number, default: 100 }, // 0-100

    // Availability
    isAvailable: { type: Boolean, default: true },
    isOnJob: { type: Boolean, default: false },
    currentLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
      updatedAt: { type: Date },
    },

    // Current job
    currentOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },

    // Documents
    documents: [{
      type: { type: String },
      url: { type: String },
      publicId: { type: String },
      expiresAt: { type: Date },
    }],

    // Termination
    terminatedAt: { type: Date, default: null },
    terminationReason: { type: String },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

employeeSchema.index({ user: 1 });
employeeSchema.index({ isAvailable: 1 });
employeeSchema.index({ currentLocation: '2dsphere' });

// Auto-generate employee ID
employeeSchema.pre('save', async function (next) {
  if (!this.employeeId) {
    const count = await this.constructor.countDocuments();
    this.employeeId = `EMP-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Employee', employeeSchema);
