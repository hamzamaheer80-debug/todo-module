const crypto = require('crypto');
const { otp: config } = require('../config/env');

const generateOtp = () => crypto.randomInt(100000, 1000000).toString();

const hashOtp = (code) => crypto.createHmac('sha256', config.secret).update(String(code)).digest('hex');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

function compareOtp(code, hash) {
  const a = Buffer.from(hashOtp(code));
  const b = Buffer.from(String(hash));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { generateOtp, hashOtp, hashToken, compareOtp };
