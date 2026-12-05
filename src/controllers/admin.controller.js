const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/response');
const { paginate, pageMeta, escapeRegex } = require('../utils/pagination');
const { revokeUserTokens } = require('../services/token.service');

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { search, role, isActive, isVerified } = req.query;
  const pagination = paginate(req.query);

  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined) filter.isActive = isActive;
  if (isVerified !== undefined) filter.isVerified = isVerified;
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
    User.countDocuments(filter),
  ]);

  sendResponse(res, 200, 'Users fetched', { users }, pageMeta(pagination, total));
});

exports.activateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.isActive) throw new ApiError(400, 'User is already active');

  user.isActive = true;
  await user.save();
  sendResponse(res, 200, 'User activated', { user });
});

exports.deactivateUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new ApiError(400, 'You cannot deactivate your own account');

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (!user.isActive) throw new ApiError(400, 'User is already inactive');

  user.isActive = false;
  await user.save();
  await revokeUserTokens(user._id);
  sendResponse(res, 200, 'User deactivated', { user });
});
