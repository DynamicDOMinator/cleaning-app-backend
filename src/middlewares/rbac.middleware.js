const AppError = require('../utils/AppError');

/**
 * Role-Based Access Control middleware factory
 * Usage: authorize('admin', 'super_admin')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(`Access denied. Required roles: ${roles.join(', ')}`, 403));
    }
    next();
  };
};

/**
 * Resource ownership check
 * Ensures user can only access their own resources (unless admin)
 */
const ownerOrAdmin = (userIdPath = 'params.id') => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    const adminRoles = ['super_admin', 'admin'];
    if (adminRoles.includes(req.user.role)) return next();

    const resourceUserId = userIdPath.split('.').reduce((obj, key) => obj?.[key], req);
    if (!resourceUserId || resourceUserId.toString() !== req.user._id.toString()) {
      return next(new AppError('Access denied', 403));
    }
    next();
  };
};

const PERMISSIONS = {
  super_admin: ['*'],
  admin: [
    'orders:read', 'orders:write', 'orders:assign',
    'users:read', 'users:write',
    'employees:read', 'employees:write',
    'services:read', 'services:write',
    'coupons:read', 'coupons:write',
    'reports:read',
    'settings:read', 'settings:write',
    'banners:read', 'banners:write',
    'notifications:send',
  ],
  call_center: ['orders:read', 'orders:write', 'orders:assign', 'users:read', 'customers:read'],
  supervisor: ['orders:read', 'employees:read', 'employees:write', 'attendance:read', 'attendance:write'],
  employee: ['orders:read', 'orders:complete', 'attendance:write', 'profile:write'],
  customer: ['orders:read', 'orders:create', 'profile:write', 'reviews:write'],
};

const hasPermission = (role, permission) => {
  const perms = PERMISSIONS[role] || [];
  return perms.includes('*') || perms.includes(permission);
};

const checkPermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required', 401));
    if (!hasPermission(req.user.role, permission)) {
      return next(new AppError('Insufficient permissions', 403));
    }
    next();
  };
};

module.exports = { authorize, ownerOrAdmin, checkPermission, hasPermission };
