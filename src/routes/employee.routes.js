const express = require('express');
const router = express.Router();
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const LeaveRequest = require('../models/LeaveRequest');
const userRepository = require('../repositories/UserRepository');
const { authenticate } = require('../middlewares/auth.middleware');
const { authorize } = require('../middlewares/rbac.middleware');
const { success, created, paginated, notFound } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');
const { getDayRange } = require('../utils/helpers');

router.use(authenticate);

// Get all employees
router.get('/', authorize('super_admin', 'admin', 'supervisor'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, isAvailable } = req.query;
  const filter = {};
  if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

  const employees = await Employee.find(filter)
    .populate('user', 'name phone email avatar role')
    .populate('supervisor', 'name')
    .skip((page - 1) * limit)
    .limit(parseInt(limit))
    .lean();

  const total = await Employee.countDocuments(filter);
  return paginated(res, {
    data: employees,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) },
  });
}));

// Get employee by ID
router.get('/:id', asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id)
    .populate('user', 'name phone email avatar')
    .populate('supervisor', 'name phone')
    .lean();
  if (!employee) return notFound(res, 'Employee not found');
  return success(res, employee);
}));

// Get my employee profile
router.get('/me/profile', authorize('employee'), asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ user: req.user._id })
    .populate('user', 'name phone email avatar fcmTokens')
    .lean();
  if (!employee) return notFound(res, 'Employee profile not found');
  return success(res, employee);
}));

// Update GPS location
router.patch('/location', authorize('employee'), asyncHandler(async (req, res) => {
  const { longitude, latitude } = req.body;
  const employee = await Employee.findOneAndUpdate(
    { user: req.user._id },
    {
      'currentLocation.coordinates': [longitude, latitude],
      'currentLocation.updatedAt': new Date(),
    },
    { new: true }
  );
  return success(res, { location: employee?.currentLocation });
}));

// Attendance check-in
router.post('/attendance/check-in', authorize('employee'), asyncHandler(async (req, res) => {
  const { longitude, latitude } = req.body;
  const employee = await Employee.findOne({ user: req.user._id });
  if (!employee) return notFound(res, 'Employee not found');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const existing = await Attendance.findOne({ employee: employee._id, date: today });
  if (existing?.checkIn?.time) return success(res, existing, 'Already checked in');

  const attendance = await Attendance.findOneAndUpdate(
    { employee: employee._id, date: today },
    {
      user: req.user._id,
      'checkIn.time': new Date(),
      'checkIn.location': { type: 'Point', coordinates: [longitude, latitude] },
      status: 'present',
    },
    { upsert: true, new: true }
  );
  return created(res, attendance, 'Checked in successfully');
}));

// Attendance check-out
router.post('/attendance/check-out', authorize('employee'), asyncHandler(async (req, res) => {
  const { longitude, latitude } = req.body;
  const employee = await Employee.findOne({ user: req.user._id });
  if (!employee) return notFound(res, 'Employee not found');

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const attendance = await Attendance.findOneAndUpdate(
    { employee: employee._id, date: today, 'checkIn.time': { $exists: true } },
    {
      'checkOut.time': new Date(),
      'checkOut.location': { type: 'Point', coordinates: [longitude, latitude] },
    },
    { new: true }
  );
  if (!attendance) return notFound(res, 'No check-in found for today');
  return success(res, attendance, 'Checked out successfully');
}));

// Get attendance history
router.get('/attendance/history', authorize('employee', 'supervisor', 'admin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, employeeId, startDate, endDate } = req.query;
  let empId;

  if (req.user.role === 'employee') {
    const emp = await Employee.findOne({ user: req.user._id });
    empId = emp?._id;
  } else {
    empId = employeeId;
  }

  const filter = { employee: empId };
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const [data, total] = await Promise.all([
    Attendance.find(filter).sort({ date: -1 }).skip((page - 1) * limit).limit(parseInt(limit)).lean(),
    Attendance.countDocuments(filter),
  ]);
  return paginated(res, { data, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}));

// Leave requests
router.post('/leave', authorize('employee'), asyncHandler(async (req, res) => {
  const employee = await Employee.findOne({ user: req.user._id });
  if (!employee) return notFound(res, 'Employee not found');
  const leave = await LeaveRequest.create({ ...req.body, employee: employee._id, user: req.user._id });
  return created(res, leave);
}));

router.get('/leave/requests', authorize('supervisor', 'admin', 'super_admin', 'employee'), asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (req.user.role === 'employee') {
    const emp = await Employee.findOne({ user: req.user._id });
    if (emp) filter.employee = emp._id;
  }
  if (status) filter.status = status;

  const [data, total] = await Promise.all([
    LeaveRequest.find(filter).populate('employee').sort({ createdAt: -1 }).skip((page-1)*limit).limit(parseInt(limit)).lean(),
    LeaveRequest.countDocuments(filter),
  ]);
  return paginated(res, { data, pagination: { page: parseInt(page), limit: parseInt(limit), total } });
}));

router.patch('/leave/:id/review', authorize('supervisor', 'admin', 'super_admin'), asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  const leave = await LeaveRequest.findByIdAndUpdate(
    req.params.id,
    { status, reviewNote, reviewedBy: req.user._id, reviewedAt: new Date() },
    { new: true }
  );
  if (!leave) return notFound(res, 'Leave request not found');
  return success(res, leave, 'Leave request reviewed');
}));

// Employee performance stats
router.get('/:id/performance', asyncHandler(async (req, res) => {
  const employee = await Employee.findById(req.params.id).populate('user', 'name').lean();
  if (!employee) return notFound(res, 'Employee not found');
  return success(res, {
    averageRating: employee.averageRating,
    totalJobsCompleted: employee.totalJobsCompleted,
    performanceScore: employee.performanceScore,
    totalEarnings: employee.totalEarnings,
    totalBonuses: employee.totalBonuses,
    totalPenalties: employee.totalPenalties,
  });
}));

module.exports = router;
