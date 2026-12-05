const Joi = require('joi');
const { email, password, otp, name } = require('./common');

const confirmPassword = Joi.string()
  .valid(Joi.ref('newPassword'))
  .required()
  .messages({ 'any.only': 'confirmPassword does not match newPassword' });

module.exports = {
  signup: {
    body: Joi.object({ name: name.required(), email, password }),
  },
  login: {
    body: Joi.object({ email, password: Joi.string().required() }),
  },
  verifyAccount: {
    body: Joi.object({ email, code: otp }),
  },
  emailOnly: {
    body: Joi.object({ email }),
  },
  resetPassword: {
    body: Joi.object({ email, code: otp, newPassword: password, confirmPassword }),
  },
  refreshToken: {
    body: Joi.object({ refreshToken: Joi.string().required() }),
  },
};
