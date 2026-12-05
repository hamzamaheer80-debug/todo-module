const rateLimit = require('express-rate-limit');

const skip = () => process.env.NODE_ENV === 'test';

const options = (limit) => ({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message: { success: false, message: 'Too many requests, please try again later' },
});

const apiLimiter = rateLimit(options(200));
const authLimiter = rateLimit(options(30));

module.exports = { apiLimiter, authLimiter };
