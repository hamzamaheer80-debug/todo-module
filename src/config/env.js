require('dotenv').config({ quiet: true });

const required = ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'OTP_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length && process.env.NODE_ENV !== 'test') {
  console.error(`Missing environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

const smtpPort = Number(process.env.SMTP_PORT) || 587;

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI,

  jwt: {
    secret: process.env.JWT_SECRET || 'test-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'test-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  otp: {
    secret: process.env.OTP_SECRET || 'test-otp-secret',
    expiresInMinutes: Number(process.env.OTP_EXPIRES_MINUTES) || 10,
    resendAfterSeconds: 60,
    maxAttempts: 5,
    showInResponse: process.env.SHOW_OTP_IN_RESPONSE === 'true',
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: smtpPort,
    secure: smtpPort === 465,
    user: process.env.SMTP_USER,
    // Gmail app passwords are shown with spaces; strip them.
    pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''),
    from: process.env.MAIL_FROM,
  },

  admin: {
    name: process.env.ADMIN_NAME || 'Admin',
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },

  corsOrigin: process.env.CORS_ORIGIN || '*',
};
