const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { jwt: config } = require('../config/env');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const { hashToken } = require('../utils/otp');

const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, config.secret, { expiresIn: config.expiresIn });

const verifyAccessToken = (token) => jwt.verify(token, config.secret);

async function createRefreshToken(user) {
  const token = jwt.sign({ id: user._id, jti: crypto.randomUUID() }, config.refreshSecret, {
    expiresIn: config.refreshExpiresIn,
  });
  const { exp } = jwt.decode(token);

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(token),
    expiresAt: new Date(exp * 1000),
  });

  return token;
}

async function generateAuthTokens(user) {
  return {
    accessToken: signAccessToken(user),
    refreshToken: await createRefreshToken(user),
  };
}

async function revokeUserTokens(userId) {
  await RefreshToken.updateMany({ user: userId, revokedAt: null }, { revokedAt: new Date() });
}

// Validates the refresh token and revokes it (rotation).
// If an already revoked token comes back, someone may have stolen it,
// so every session of that user is ended.
async function useRefreshToken(token) {
  try {
    jwt.verify(token, config.refreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(token) });
  if (!stored) throw new ApiError(401, 'Invalid or expired refresh token');

  if (stored.revokedAt) {
    await revokeUserTokens(stored.user);
    throw new ApiError(401, 'Refresh token already used, please login again');
  }

  stored.revokedAt = new Date();
  await stored.save();
  return stored.user;
}

async function revokeRefreshToken(token) {
  await RefreshToken.updateOne({ tokenHash: hashToken(token), revokedAt: null }, { revokedAt: new Date() });
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  generateAuthTokens,
  useRefreshToken,
  revokeRefreshToken,
  revokeUserTokens,
};
