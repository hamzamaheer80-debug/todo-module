const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  const errors = [];

  for (const key of ['params', 'query', 'body']) {
    if (!schema[key]) continue;

    const { value, error } = schema[key].validate(req[key] || {}, {
      abortEarly: false,
      stripUnknown: true,
      errors: { wrap: { label: false } },
    });

    if (error) {
      error.details.forEach((d) => errors.push({ field: d.path.join('.'), message: d.message }));
    } else if (key === 'query') {
      // req.query is a getter in Express 5
      Object.defineProperty(req, 'query', { value, writable: true, configurable: true });
    } else {
      req[key] = value;
    }
  }

  if (errors.length) return next(new ApiError(400, 'Validation failed', errors));
  next();
};

module.exports = validate;
