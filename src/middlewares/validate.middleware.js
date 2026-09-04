const AppError = require('../utils/AppError');

/**
 * Joi validation middleware factory
 * Usage: validate(schema) — validates req.body, req.query, or req.params
 */
const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const target = source === 'body' ? req.body
      : source === 'query' ? req.query
      : req.params;

    const { error, value } = schema.validate(target, {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });

    if (error) {
      const errors = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/['"]/g, ''),
      }));
      return next(new AppError('Validation failed', 422, errors));
    }

    // Assign cleaned & cast values back
    if (source === 'body') req.body = value;
    else if (source === 'query') req.query = value;
    else req.params = value;

    next();
  };
};

module.exports = { validate };
