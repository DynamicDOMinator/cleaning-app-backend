/**
 * Base Repository — Generic data access layer
 * All domain repositories extend this class.
 */
class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async findById(id, options = {}) {
    const query = this.model.findById(id);
    if (options.populate) query.populate(options.populate);
    if (options.select) query.select(options.select);
    return query.lean(options.lean !== false);
  }

  async findOne(filter = {}, options = {}) {
    const query = this.model.findOne(filter);
    if (options.populate) query.populate(options.populate);
    if (options.select) query.select(options.select);
    if (options.lean !== false) query.lean();
    return query.exec();
  }

  async findAll(filter = {}, options = {}) {
    const {
      page = 1,
      limit = 20,
      sort = { createdAt: -1 },
      populate = null,
      select = null,
      lean = true,
    } = options;

    const skip = (page - 1) * limit;
    const query = this.model.find(filter).sort(sort).skip(skip).limit(limit);
    if (populate) query.populate(populate);
    if (select) query.select(select);
    if (lean) query.lean();

    const [data, total] = await Promise.all([
      query.exec(),
      this.model.countDocuments(filter),
    ]);

    return {
      data,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  async create(data) {
    const doc = await this.model.create(data);
    return doc;
  }

  async createMany(dataArray) {
    return this.model.insertMany(dataArray);
  }

  async updateById(id, data, options = {}) {
    return this.model.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true, ...options }
    );
  }

  async updateOne(filter, data, options = {}) {
    return this.model.findOneAndUpdate(
      filter,
      { $set: data },
      { new: true, runValidators: true, ...options }
    );
  }

  async updateMany(filter, data) {
    return this.model.updateMany(filter, { $set: data });
  }

  async deleteById(id) {
    return this.model.findByIdAndDelete(id);
  }

  async deleteMany(filter) {
    return this.model.deleteMany(filter);
  }

  async count(filter = {}) {
    return this.model.countDocuments(filter);
  }

  async exists(filter) {
    return this.model.exists(filter);
  }

  async aggregate(pipeline) {
    return this.model.aggregate(pipeline);
  }
}

module.exports = BaseRepository;
