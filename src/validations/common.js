const Joi = require('joi');

const objectId = Joi.string()
  .hex()
  .length(24)
  .messages({ 'string.hex': 'Invalid id', 'string.length': 'Invalid id' });

const email = Joi.string().trim().lowercase().email().required();

const password = Joi.string()
  .min(8)
  .max(64)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  .required()
  .messages({ 'string.pattern.base': '{#label} must have an uppercase letter, a lowercase letter and a number' });

const otp = Joi.string()
  .pattern(/^\d{6}$/)
  .required()
  .messages({ 'string.pattern.base': 'code must be 6 digits' });

const name = Joi.string().trim().min(2).max(50);

const page = Joi.number().integer().min(1).default(1);
const limit = Joi.number().integer().min(1).max(100).default(10);

const idParam = Joi.object({ id: objectId.required() });

module.exports = { objectId, email, password, otp, name, page, limit, idParam };
