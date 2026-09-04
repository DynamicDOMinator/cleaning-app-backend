const serviceRepository = require('../repositories/ServiceRepository');
const BaseRepository = require('../repositories/BaseRepository');
const ServiceCategory = require('../models/ServiceCategory');
const Service = require('../models/Service');
const { uploadToCloudinary } = require('../config/cloudinary');
const { success, created, paginated, notFound } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

const categoryRepo = new BaseRepository(ServiceCategory);

// ─── Categories ──────────────────────────────────────────────────────────────

const getCategories = asyncHandler(async (req, res) => {
  const categories = await categoryRepo.findAll({ isActive: true }, {
    sort: { sortOrder: 1 },
    limit: 100,
  });
  return success(res, categories);
});

const createCategory = asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer, 'united-cleaning/categories');
    imageData = { image: result.secure_url, imagePublicId: result.public_id };
  }
  const category = await categoryRepo.create({ ...req.body, ...imageData });
  return created(res, category);
});

const updateCategory = asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer, 'united-cleaning/categories');
    imageData = { image: result.secure_url, imagePublicId: result.public_id };
  }
  const category = await categoryRepo.updateById(req.params.id, { ...req.body, ...imageData });
  if (!category) return notFound(res, 'Category not found');
  return success(res, category, 'Category updated');
});

const deleteCategory = asyncHandler(async (req, res) => {
  await categoryRepo.deleteById(req.params.id);
  return success(res, null, 'Category deleted');
});

// ─── Services ─────────────────────────────────────────────────────────────────

const getServices = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, category, serviceType, featured, isActive } = req.query;
  // Admin sees all services; public API can filter by isActive=true
  const filter = {};
  if (isActive !== undefined) filter.isActive = isActive === 'true';
  if (category) filter.category = category;
  if (serviceType) filter.serviceType = serviceType;
  if (featured === 'true') filter.isFeatured = true;

  const result = await serviceRepository.findAll(filter, {
    page, limit,
    populate: { path: 'category', select: 'name nameAr icon color' },
    sort: { sortOrder: 1 },
  });
  return paginated(res, result);
});

const getService = asyncHandler(async (req, res) => {
  const service = await serviceRepository.findOne(
    { $or: [{ _id: req.params.id }, { slug: req.params.id }] },
    { populate: { path: 'category', select: 'name nameAr icon color' } }
  );
  if (!service) return notFound(res, 'Service not found');
  return success(res, service);
});

const getFeaturedServices = asyncHandler(async (req, res) => {
  const services = await serviceRepository.findFeatured(8);
  return success(res, services);
});

function parseJSONFields(body) {
  const arrayFields = ['pricingOptions', 'roomOptions', 'areaOptions', 'cleaningTypes', 'extraCharges', 'vehicleTypes', 'subscriptionTypes', 'includedTasks', 'includedTasksAr'];
  arrayFields.forEach(field => {
    if (typeof body[field] === 'string') {
      try {
        body[field] = JSON.parse(body[field]);
      } catch (e) {
        // keep as is
      }
    }
  });
  return body;
}

const createService = asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer, 'united-cleaning/services');
    imageData = { image: result.secure_url, imagePublicId: result.public_id };
  }
  
  const body = parseJSONFields({ ...req.body });
  if (!body.category) {
    const defaultCat = await ServiceCategory.findOne();
    if (defaultCat) body.category = defaultCat._id;
  }

  const service = await serviceRepository.create({ ...body, ...imageData });
  return created(res, service);
});

const updateService = asyncHandler(async (req, res) => {
  let imageData = {};
  if (req.file) {
    const result = await uploadToCloudinary(req.file.buffer, 'united-cleaning/services');
    imageData = { image: result.secure_url, imagePublicId: result.public_id };
  }
  const body = parseJSONFields({ ...req.body });
  const service = await serviceRepository.updateById(req.params.id, { ...body, ...imageData });
  if (!service) return notFound(res, 'Service not found');
  return success(res, service, 'Service updated');
});

const deleteService = asyncHandler(async (req, res) => {
  await serviceRepository.deleteById(req.params.id);
  return success(res, null, 'Service deleted');
});

module.exports = {
  getCategories, createCategory, updateCategory, deleteCategory,
  getServices, getService, getFeaturedServices, createService, updateService, deleteService,
};
