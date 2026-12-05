const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../services/token.service');

const protect = asyncHandler(async (req, res, next) => {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) throw new ApiError(401, 'Please login to access this resource');

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    throw new ApiError(401, message);
  }

  const user = await User.findById(decoded.id).select('+passwordChangedAt');
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated');
  if (!user.isVerified) throw new ApiError(403, 'Please verify your account first');
  if (user.changedPasswordAfter(decoded.iat)) {
    throw new ApiError(401, 'Password was changed, please login again');
  }

  req.user = user;
  next();
});

const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(new ApiError(403, 'You are not allowed to perform this action'));
    }
    next();
  };

module.exports = { protect, authorize };
