const Joi = require('joi');
const { name, password, idParam, page, limit } = require('./common');

module.exports = {
  updateProfile: {
    body: Joi.object({ name: name.required() }),
  },
  changePassword: {
    body: Joi.object({
      currentPassword: Joi.string().required(),
      newPassword: password
        .invalid(Joi.ref('currentPassword'))
        .messages({ 'any.invalid': 'New password must be different from the current one' }),
      confirmPassword: Joi.string()
        .valid(Joi.ref('newPassword'))
        .required()
        .messages({ 'any.only': 'confirmPassword does not match newPassword' }),
    }),
  },
  listUsers: {
    query: Joi.object({
      page,
      limit,
      search: Joi.string().trim().allow(''),
      role: Joi.string().valid('user', 'admin'),
      isActive: Joi.boolean(),
      isVerified: Joi.boolean(),
    }),
  },
  userId: { params: idParam },
};
