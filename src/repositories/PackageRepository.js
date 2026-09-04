const BaseRepository = require('./BaseRepository');
const Package = require('../models/Package');

class PackageRepository extends BaseRepository {
  constructor() {
    super(Package);
  }

  async getAllPackages(query = {}) {
    const { isActive, service } = query;
    const filter = {};
    if (isActive !== undefined) filter.isActive = isActive === 'true';
    if (service) filter.services = service;

    return await this.model.find(filter)
      .populate('services', 'name nameAr category')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
  }

  async getPackageById(id) {
    return await this.model.findById(id).populate('services', 'name nameAr category').lean();
  }
}

module.exports = new PackageRepository();
