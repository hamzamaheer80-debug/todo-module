const Joi = require('joi');
const { idParam, page, limit } = require('./common');
const { STATUSES } = require('../models/Todo');

const title = Joi.string().trim().max(100);
const description = Joi.string().trim().allow('').max(1000);
const status = Joi.string().valid(...STATUSES);

module.exports = {
  create: {
    body: Joi.object({ title: title.required(), description, status }),
  },
  list: {
    query: Joi.object({
      page,
      limit,
      status,
      search: Joi.string().trim().allow(''),
      sortBy: Joi.string().valid('createdAt', 'updatedAt', 'title', 'status').default('createdAt'),
      order: Joi.string().valid('asc', 'desc').default('desc'),
    }),
  },
  byId: { params: idParam },
  update: {
    params: idParam,
    body: Joi.object({ title, description, status })
      .min(1)
      .messages({ 'object.min': 'Send at least one of title, description or status' }),
  },
};
