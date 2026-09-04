/**
 * Standard API response helpers
 */

const success = (res, data = null, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const created = (res, data = null, message = 'Created successfully') => {
  return success(res, data, message, 201);
};

const paginated = (res, { data, pagination }, message = 'Success') => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
};

const error = (res, message = 'Internal Server Error', statusCode = 500, errors = null) => {
  const response = { success: false, message };
  if (errors) response.errors = errors;
  return res.status(statusCode).json(response);
};

const badRequest = (res, message = 'Bad Request', errors = null) =>
  error(res, message, 400, errors);

const unauthorized = (res, message = 'Unauthorized') =>
  error(res, message, 401);

const forbidden = (res, message = 'Access denied') =>
  error(res, message, 403);

const notFound = (res, message = 'Resource not found') =>
  error(res, message, 404);

const conflict = (res, message = 'Conflict') =>
  error(res, message, 409);

const unprocessable = (res, message = 'Validation failed', errors = null) =>
  error(res, message, 422, errors);

module.exports = { success, created, paginated, error, badRequest, unauthorized, forbidden, notFound, conflict, unprocessable };
