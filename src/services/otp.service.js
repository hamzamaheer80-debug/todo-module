const { otp: config } = require('../config/env');
const ApiError = require('../utils/ApiError');
const { generateOtp, hashOtp, compareOtp } = require('../utils/otp');

function createOtp(previous) {
  if (previous?.sentAt) {
    const secondsPassed = (Date.now() - previous.sentAt.getTime()) / 1000;
    const wait = Math.ceil(config.resendAfterSeconds - secondsPassed);
    if (wait > 0) throw new ApiError(429, `Please wait ${wait}s before requesting a new code`);
  }

  const code = generateOtp();
  return {
    code,
    otp: {
      hash: hashOtp(code),
      expiresAt: new Date(Date.now() + config.expiresInMinutes * 60 * 1000),
      sentAt: new Date(),
      attempts: 0,
    },
  };
}

// Returns true for a correct code. On a wrong code the attempt counter
// goes up, so the caller has to save the user afterwards.
function verifyOtp(otp, code) {
  if (!otp?.hash) throw new ApiError(400, 'Invalid or expired code');
  if (otp.attempts >= config.maxAttempts) {
    throw new ApiError(429, 'Too many wrong attempts, please request a new code');
  }
  if (otp.expiresAt < new Date()) throw new ApiError(400, 'Code has expired, please request a new one');

  if (!compareOtp(code, otp.hash)) {
    otp.attempts += 1;
    return false;
  }
  return true;
}

module.exports = { createOtp, verifyOtp };
