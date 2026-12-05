const User = require('../models/User');
const { otp: otpConfig } = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/response');
const { createOtp, verifyOtp } = require('../services/otp.service');
const { sendVerificationEmail, sendResetPasswordEmail } = require('../services/email.service');
const tokenService = require('../services/token.service');

// Lets you test with Postman when email is not set up (SHOW_OTP_IN_RESPONSE=true)
const withCode = (data, code) => (otpConfig.showInResponse ? { ...data, code } : data);

exports.signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    const message = exists.isVerified
      ? 'Email is already registered'
      : 'Email is already registered but not verified, please request a new code';
    throw new ApiError(409, message);
  }

  const { code, otp } = createOtp();
  const user = await User.create({ name, email, password, verifyOtp: otp });
  const emailSent = await sendVerificationEmail(user, code);

  sendResponse(res, 201, 'Signup successful, verification code sent to your email', withCode({ user, emailSent }, code));
});

exports.verifyAccount = asyncHandler(async (req, res) => {
  const { email, code } = req.body;

  const user = await User.findOne({ email }).select('+verifyOtp');
  if (!user) throw new ApiError(400, 'Invalid or expired code');
  if (user.isVerified) throw new ApiError(400, 'Account is already verified');

  if (!verifyOtp(user.verifyOtp, code)) {
    await user.save();
    throw new ApiError(400, 'Invalid or expired code');
  }

  user.isVerified = true;
  user.verifyOtp = undefined;
  await user.save();

  sendResponse(res, 200, 'Account verified successfully', { user });
});

exports.resendVerification = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+verifyOtp');
  if (!user) throw new ApiError(404, 'No account found with this email');
  if (user.isVerified) throw new ApiError(400, 'Account is already verified');

  const { code, otp } = createOtp(user.verifyOtp);
  user.verifyOtp = otp;
  await user.save();
  const emailSent = await sendVerificationEmail(user, code);

  sendResponse(res, 200, 'A new verification code has been sent', withCode({ emailSent }, code));
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isVerified) throw new ApiError(403, 'Please verify your account before logging in');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated, contact admin');

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await tokenService.generateAuthTokens(user);
  sendResponse(res, 200, 'Login successful', { user, ...tokens });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const message = 'If this email is registered, a password reset code has been sent';

  const user = await User.findOne({ email: req.body.email }).select('+resetOtp');
  // same response for unknown emails so nobody can check which emails exist
  if (!user || !user.isActive) return sendResponse(res, 200, message);

  const { code, otp } = createOtp(user.resetOtp);
  user.resetOtp = otp;
  await user.save();
  const emailSent = await sendResetPasswordEmail(user, code);

  sendResponse(res, 200, message, withCode({ emailSent }, code));
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { email, code, newPassword } = req.body;

  const user = await User.findOne({ email }).select('+resetOtp');
  if (!user) throw new ApiError(400, 'Invalid or expired code');

  if (!verifyOtp(user.resetOtp, code)) {
    await user.save();
    throw new ApiError(400, 'Invalid or expired code');
  }

  user.password = newPassword;
  user.resetOtp = undefined;
  user.isVerified = true; // they received the code on this email
  await user.save();
  await tokenService.revokeUserTokens(user._id);

  sendResponse(res, 200, 'Password reset successful, please login with your new password');
});

exports.refreshToken = asyncHandler(async (req, res) => {
  const userId = await tokenService.useRefreshToken(req.body.refreshToken);

  const user = await User.findById(userId);
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated');

  const tokens = await tokenService.generateAuthTokens(user);
  sendResponse(res, 200, 'Token refreshed', tokens);
});

exports.logout = asyncHandler(async (req, res) => {
  await tokenService.revokeRefreshToken(req.body.refreshToken);
  sendResponse(res, 200, 'Logged out successfully');
});
