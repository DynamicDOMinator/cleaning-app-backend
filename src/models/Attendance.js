const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Date, required: true },

    checkIn: {
      time: { type: Date },
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number] },
      },
      method: { type: String, enum: ['gps', 'manual', 'qr'], default: 'gps' },
    },
    checkOut: {
      time: { type: Date },
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number] },
      },
      method: { type: String, enum: ['gps', 'manual', 'qr'], default: 'gps' },
    },

    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'half_day', 'leave', 'holiday', 'day_off'],
      default: 'present',
    },

    workingHours: { type: Number, default: 0 }, // in minutes
    overtimeHours: { type: Number, default: 0 },
    regularHours: { type: Number, default: 0 },

    lateMinutes: { type: Number, default: 0 },
    earlyLeaveMinutes: { type: Number, default: 0 },

    notes: { type: String },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });

// Calculate working hours on save
attendanceSchema.pre('save', function (next) {
  if (this.checkIn?.time && this.checkOut?.time) {
    const diffMs = this.checkOut.time - this.checkIn.time;
    const totalMinutes = Math.round(diffMs / 60000);
    this.workingHours = totalMinutes;
    this.regularHours = Math.min(totalMinutes, 480); // 8 hours regular
    this.overtimeHours = Math.max(0, totalMinutes - 480);
  }
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
