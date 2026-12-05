const nodemailer = require('nodemailer');
const { smtp, otp } = require('../config/env');
const logger = require('../utils/logger');

const isConfigured = Boolean(smtp.host && smtp.user && smtp.pass);

const transporter = isConfigured
  ? nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    })
  : null;

function codeTemplate(name, text, code) {
  return `
    <div style="font-family:Arial,sans-serif;max-width:460px;margin:auto;padding:24px;border:1px solid #ddd;border-radius:8px">
      <p>Hi ${name},</p>
      <p>${text}</p>
      <h1 style="letter-spacing:6px;color:#1d3557">${code}</h1>
      <p style="color:#777;font-size:13px">This code expires in ${otp.expiresInMinutes} minutes.</p>
    </div>`;
}

async function sendMail(to, subject, html) {
  if (!transporter) {
    logger.info(`[mail skipped, SMTP not set] ${to}: ${subject}`);
    return false;
  }
  try {
    await transporter.sendMail({ from: `"Todo App" <${smtp.from || smtp.user}>`, to, subject, html });
    return true;
  } catch (err) {
    logger.error(`Could not send email to ${to}: ${err.message}`);
    return false;
  }
}

const sendVerificationEmail = (user, code) =>
  sendMail(user.email, 'Verify your account', codeTemplate(user.name, 'Your account verification code is:', code));

const sendResetPasswordEmail = (user, code) =>
  sendMail(user.email, 'Reset your password', codeTemplate(user.name, 'Your password reset code is:', code));

module.exports = { sendVerificationEmail, sendResetPasswordEmail, transporter };
