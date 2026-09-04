const BaseRepository = require('./BaseRepository');
const Service = require('../models/Service');

class ServiceRepository extends BaseRepository {
  constructor() {
    super(Service);
  }

  async findByCategory(categoryId, options = {}) {
    return this.findAll({ category: categoryId, isActive: true }, options);
  }

  async findFeatured(limit = 6) {
    return this.model
      .find({ isFeatured: true, isActive: true })
      .sort({ sortOrder: 1 })
      .limit(limit)
      .populate('category', 'name nameAr')
      .lean();
  }

  async findByType(serviceType) {
    return this.model
      .find({ serviceType, isActive: true })
      .populate('category', 'name nameAr')
      .lean();
  }

  async findWithCategory(options = {}) {
    return this.findAll({ isActive: true }, {
      ...options,
      populate: { path: 'category', select: 'name nameAr icon color' },
      sort: { sortOrder: 1, createdAt: -1 },
    });
  }
}

module.exports = new ServiceRepository();
