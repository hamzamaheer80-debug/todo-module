const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');

function toApiError(err) {
  if (err instanceof ApiError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(400, 'Validation failed', errors);
  }
  if (err instanceof mongoose.Error.CastError) return new ApiError(400, `Invalid ${err.path}`);
  if (err.code === 11000) return new ApiError(409, `${Object.keys(err.keyValue)[0]} already exists`);
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'Invalid JSON body');

  return null;
}

function notFound(req, res, next) {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const apiError = toApiError(err);

  if (!apiError) {
    logger.error(err);
    return res.status(500).json({ success: false, message: 'Something went wrong' });
  }

  const body = { success: false, message: apiError.message };
  if (apiError.errors) body.errors = apiError.errors;
  res.status(apiError.statusCode).json(body);
}

module.exports = { notFound, errorHandler, toApiError };
