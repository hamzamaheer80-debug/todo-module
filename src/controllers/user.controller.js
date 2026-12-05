const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/response');
const tokenService = require('../services/token.service');

exports.getProfile = asyncHandler(async (req, res) => {
  sendResponse(res, 200, 'Profile fetched', { user: req.user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  req.user.name = req.body.name;
  await req.user.save();
  sendResponse(res, 200, 'Profile updated', { user: req.user });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  // log out other devices and give this one fresh tokens
  await tokenService.revokeUserTokens(user._id);
  const tokens = await tokenService.generateAuthTokens(user);

  sendResponse(res, 200, 'Password changed successfully', tokens);
});
