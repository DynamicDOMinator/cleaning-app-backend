const packageRepo = require('../repositories/PackageRepository');
const { success, created, notFound, badRequest } = require('../utils/response');
const asyncHandler = require('../utils/asyncHandler');

class PackageController {
  create = asyncHandler(async (req, res) => {
    const pkg = await packageRepo.create(req.body);
    return created(res, pkg, 'Package created successfully');
  });

  getAll = asyncHandler(async (req, res) => {
    const packages = await packageRepo.getAllPackages(req.query);
    return success(res, packages);
  });

  getById = asyncHandler(async (req, res) => {
    const pkg = await packageRepo.getPackageById(req.params.id);
    if (!pkg) return notFound(res, 'Package not found');
    return success(res, pkg);
  });

  update = asyncHandler(async (req, res) => {
    const pkg = await packageRepo.updateById(req.params.id, req.body);
    if (!pkg) return notFound(res, 'Package not found');
    return success(res, pkg, 'Package updated successfully');
  });

  delete = asyncHandler(async (req, res) => {
    const pkg = await packageRepo.deleteById(req.params.id);
    if (!pkg) return notFound(res, 'Package not found');
    return success(res, null, 'Package deleted successfully');
  });
}

module.exports = new PackageController();
