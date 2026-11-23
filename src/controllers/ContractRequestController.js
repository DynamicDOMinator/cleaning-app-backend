const ContractRequest = require('../models/ContractRequest');
const { success, created, notFound, badRequest } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

// Create a new contract request (from mobile app or website)
const createContractRequest = asyncHandler(async (req, res) => {
  const {
    contractType,
    organizationName,
    contactPerson,
    phone,
    email,
    city,
    address,
    scopeArea,
    servicesRequired,
    duration,
    startDate,
    notes,
  } = req.body;

  if (!organizationName || !contactPerson || !phone) {
    return badRequest(res, 'يرجى ملء جميع الحقول المطلوبة: اسم الجهة، اسم المسؤول، ورقم الهاتف.');
  }

  const contract = await ContractRequest.create({
    contractType: contractType || 'government',
    organizationName,
    contactPerson,
    phone,
    email,
    city,
    address,
    scopeArea,
    servicesRequired: Array.isArray(servicesRequired) ? servicesRequired : (servicesRequired ? [servicesRequired] : []),
    duration,
    startDate,
    notes,
    user: req.user?._id || null,
  });

  return created(res, contract, 'تم استلام طلب التعاقد بنجاح، سيقوم فريقنا بالتواصل معكم في أقرب وقت.');
});

// Get all contract requests with filters & pagination (Admin)
const getContractRequests = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50, contractType, status, search } = req.query;

  const query = {};
  if (contractType && contractType !== 'all') {
    query.contractType = contractType;
  }
  if (status && status !== 'all') {
    query.status = status;
  }
  if (search) {
    query.$or = [
      { organizationName: { $regex: search, $options: 'i' } },
      { contactPerson: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { city: { $regex: search, $options: 'i' } },
    ];
  }

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  const [contracts, total] = await Promise.all([
    ContractRequest.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate('user', 'name nameAr email phone'),
    ContractRequest.countDocuments(query),
  ]);

  // Statistics for quick badge counts
  const [totalAll, totalGov, totalCompound, totalPending] = await Promise.all([
    ContractRequest.countDocuments(),
    ContractRequest.countDocuments({ contractType: 'government' }),
    ContractRequest.countDocuments({ contractType: 'compound' }),
    ContractRequest.countDocuments({ status: 'pending' }),
  ]);

  return success(res, {
    data: contracts,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
    stats: {
      total: totalAll,
      government: totalGov,
      compound: totalCompound,
      pending: totalPending,
    },
  });
});

// Get single contract request by ID (Admin)
const getContractRequestById = asyncHandler(async (req, res) => {
  const contract = await ContractRequest.findById(req.params.id).populate('user', 'name nameAr email phone');
  if (!contract) return notFound(res, 'طلب التعاقد غير موجود.');
  return success(res, contract);
});

// Update status and admin notes (Admin)
const updateContractStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes, replyMessage } = req.body;
  const updateData = {};

  if (status) updateData.status = status;
  if (adminNotes !== undefined) updateData.adminNotes = adminNotes;
  if (replyMessage !== undefined) {
    updateData.replyMessage = replyMessage;
    updateData.repliedAt = new Date();
  }

  const contract = await ContractRequest.findByIdAndUpdate(
    req.params.id,
    updateData,
    { new: true, runValidators: true }
  );

  if (!contract) return notFound(res, 'طلب التعاقد غير موجود.');
  return success(res, contract, 'تم تحديث حالة طلب التعاقد بنجاح.');
});

// Reply to contract request (Admin records reply/contact info)
const replyToContract = asyncHandler(async (req, res) => {
  const { replyMessage, status, adminNotes } = req.body;

  if (!replyMessage && !adminNotes) {
    return badRequest(res, 'يرجى كتابة نص الرد أو الملاحظات الإدارية.');
  }

  const contract = await ContractRequest.findByIdAndUpdate(
    req.params.id,
    {
      replyMessage,
      adminNotes,
      status: status || 'contacted',
      repliedAt: new Date(),
    },
    { new: true }
  );

  if (!contract) return notFound(res, 'طلب التعاقد غير موجود.');
  return success(res, contract, 'تم تسجيل الرد على طلب التعاقد بنجاح.');
});

// Delete contract request (Admin)
const deleteContractRequest = asyncHandler(async (req, res) => {
  const contract = await ContractRequest.findByIdAndDelete(req.params.id);
  if (!contract) return notFound(res, 'طلب التعاقد غير موجود.');
  return success(res, null, 'تم حذف طلب التعاقد بنجاح.');
});

module.exports = {
  createContractRequest,
  getContractRequests,
  getContractRequestById,
  updateContractStatus,
  replyToContract,
  deleteContractRequest,
};
