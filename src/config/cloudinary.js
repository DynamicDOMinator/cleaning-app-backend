const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

const isCloudinaryConfigured = () => {
  const key = process.env.CLOUDINARY_API_KEY;
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const secret = process.env.CLOUDINARY_API_SECRET;
  return key && cloud && secret && !key.includes('your_') && !cloud.includes('your_');
};

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const uploadToCloudinary = async (buffer, folder = 'united-cleaning', options = {}) => {
  if (isCloudinaryConfigured()) {
    try {
      return await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'auto',
            quality: 'auto',
            fetch_format: 'auto',
            ...options,
          },
          (error, result) => {
            if (error) {
              logger.error('Cloudinary upload error:', error);
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        const streamifier = require('streamifier');
        streamifier.createReadStream(buffer).pipe(uploadStream);
      });
    } catch (e) {
      logger.warn('Cloudinary failed, falling back to local storage');
    }
  }

  // Local storage fallback
  try {
    const uploadDir = path.join(__dirname, '../../public/uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const filename = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.jpg`;
    const filePath = path.join(uploadDir, filename);
    fs.writeFileSync(filePath, buffer);

    const baseHost = process.env.BASE_URL || 'http://192.168.100.183:5001';
    return {
      secure_url: `${baseHost}/public/uploads/${filename}`,
      public_id: filename,
    };
  } catch (localErr) {
    logger.error('Local upload fallback error:', localErr);
    // Ultimate fallback: Base64 data URI
    const b64 = buffer.toString('base64');
    return {
      secure_url: `data:image/jpeg;base64,${b64}`,
      public_id: 'data-uri',
    };
  }
};

const deleteFromCloudinary = async (publicId) => {
  if (isCloudinaryConfigured() && publicId && !publicId.startsWith('data-uri')) {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      return result;
    } catch (error) {
      logger.error('Cloudinary delete error:', error);
    }
  }
};

module.exports = { cloudinary, uploadToCloudinary, deleteFromCloudinary };
