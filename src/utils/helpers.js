/**
 * General helpers / utilities
 */

/**
 * Pick specific fields from object
 */
const pick = (obj, fields) =>
  fields.reduce((acc, key) => { if (key in obj) acc[key] = obj[key]; return acc; }, {});

/**
 * Omit specific fields from object
 */
const omit = (obj, fields) =>
  Object.fromEntries(Object.entries(obj).filter(([k]) => !fields.includes(k)));

/**
 * Sleep utility
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Paginate array in memory
 */
const paginateArray = (array, page = 1, limit = 20) => {
  const start = (page - 1) * limit;
  const data = array.slice(start, start + limit);
  return {
    data,
    pagination: {
      page,
      limit,
      total: array.length,
      pages: Math.ceil(array.length / limit),
      hasNext: start + limit < array.length,
      hasPrev: page > 1,
    },
  };
};

/**
 * Format price in SAR
 */
const formatPrice = (amount, currency = 'SAR') => {
  return new Intl.NumberFormat('ar-SA', {
    style: 'currency',
    currency,
  }).format(amount);
};

/**
 * Calculate tax
 */
const calculateTax = (amount, taxPercent = 15) => {
  return Math.round(amount * (taxPercent / 100) * 100) / 100;
};

/**
 * Generate random string
 */
const randomString = (length = 8) => {
  return Math.random().toString(36).substring(2, 2 + length).toUpperCase();
};

/**
 * Safe JSON parse
 */
const safeJsonParse = (str, fallback = null) => {
  try { return JSON.parse(str); } catch { return fallback; }
};

/**
 * Format date for Arabic locale
 */
const formatDateAr = (date) => {
  return new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(date));
};

/**
 * Check if date is today
 */
const isToday = (date) => {
  const today = new Date();
  const d = new Date(date);
  return d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear();
};

/**
 * Get start and end of day
 */
const getDayRange = (date = new Date()) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

/**
 * Get start and end of month
 */
const getMonthRange = (date = new Date()) => {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
};

module.exports = {
  pick,
  omit,
  sleep,
  paginateArray,
  formatPrice,
  calculateTax,
  randomString,
  safeJsonParse,
  formatDateAr,
  isToday,
  getDayRange,
  getMonthRange,
};
