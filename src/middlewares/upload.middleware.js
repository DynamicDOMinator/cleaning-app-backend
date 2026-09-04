const multer = require('multer');
const AppError = require('../utils/AppError');

// Use memory storage — files go directly to Cloudinary
const storage = multer.memoryStorage();

const fileFilter = (allowedTypes) => (req, file, cb) => {
  const mime = file.mimetype;
  const isAllowed = allowedTypes.some((type) => mime.startsWith(type));
  if (isAllowed) {
    cb(null, true);
  } else {
    cb(new AppError(`File type not allowed. Allowed: ${allowedTypes.join(', ')}`, 400), false);
  }
};

/**
 * Image upload middleware — single file
 */
const uploadImage = (fieldName = 'image', maxSizeMB = 5) =>
  multer({
    storage,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
    fileFilter: fileFilter(['image/']),
  }).single(fieldName);

/**
 * Image upload middleware — multiple files
 */
const uploadImages = (fieldName = 'images', maxCount = 10, maxSizeMB = 5) =>
  multer({
    storage,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
    fileFilter: fileFilter(['image/']),
  }).array(fieldName, maxCount);

/**
 * Mixed upload — multiple fields
 */
const uploadFields = (fields) =>
  multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: fileFilter(['image/', 'application/pdf']),
  }).fields(fields);

/**
 * Handle multer errors
 */
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return next(new AppError('File too large', 400));
    if (err.code === 'LIMIT_FILE_COUNT') return next(new AppError('Too many files', 400));
    return next(new AppError(err.message, 400));
  }
  next(err);
};

module.exports = { uploadImage, uploadImages, uploadFields, handleUploadError };
