/**
 * Runs every API once against your real MongoDB + SMTP and prints the result.
 *
 *   npm run check
 *
 * It uses a separate database (todo_api_check) on the same cluster and deletes
 * it at the end, so your real data is not touched. Emails are sent to your
 * own SMTP_USER address (with a +tag), so you can see them in your inbox.
 */
process.env.SHOW_OTP_IN_RESPONSE = 'true';
process.env.ADMIN_EMAIL = '';

const mongoose = require('mongoose');
const env = require('../src/config/env');
const app = require('../src/app');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');

const results = [];
let baseUrl;

async function call(name, method, path, { body, token, expect = 200 } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  const passed = res.status === expect;
  results.push({ passed, name, method, path, status: res.status, message: json.message });
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${res.status}  ${method.padEnd(6)} ${path}  - ${json.message}`);
  return json.data || {};
}

async function run() {
  const tag = Date.now();
  const [local, domain] = (env.smtp.user || 'test@example.com').split('@');
  const email = `${local}+todo${tag}@${domain}`;
  const adminEmail = `admin${tag}@example.com`;
  const password = 'Password123';
  const newPassword = 'NewPassword456';

  console.log('\n--- Auth ---');
  const signup = await call('Signup', 'POST', '/auth/signup', {
    body: { name: 'Check User', email, password },
    expect: 201,
  });
  console.log(`      verification email sent: ${signup.emailSent}`);

  await call('Login before verify (should fail)', 'POST', '/auth/login', { body: { email, password }, expect: 403 });

  await User.updateOne({ email }, { 'verifyOtp.sentAt': new Date(Date.now() - 120000) });
  const resend = await call('Resend Verification', 'POST', '/auth/resend-verification', { body: { email } });

  await call('Verify Account', 'POST', '/auth/verify-account', { body: { email, code: resend.code } });

  let login = await call('Login', 'POST', '/auth/login', { body: { email, password } });

  const refreshed = await call('Refresh Token', 'POST', '/auth/refresh-token', {
    body: { refreshToken: login.refreshToken },
  });
  await call('Logout', 'POST', '/auth/logout', { body: { refreshToken: refreshed.refreshToken } });

  const forgot = await call('Forgot Password', 'POST', '/auth/forgot-password', { body: { email } });
  console.log(`      reset email sent: ${forgot.emailSent}`);
  await call('Reset Password', 'POST', '/auth/reset-password', {
    body: { email, code: forgot.code, newPassword, confirmPassword: newPassword },
  });

  login = await call('Login with new password', 'POST', '/auth/login', { body: { email, password: newPassword } });
  const token = login.accessToken;

  console.log('\n--- Todo ---');
  const { todo } = await call('Create Todo', 'POST', '/todos', {
    token,
    body: { title: 'Check todo', description: 'Created by check script' },
    expect: 201,
  });
  await call('Get All Todos', 'GET', '/todos?page=1&limit=10&status=pending&search=check', { token });
  await call('Get Todo By ID', 'GET', `/todos/${todo._id}`, { token });
  await call('Update Todo', 'PATCH', `/todos/${todo._id}`, { token, body: { status: 'completed' } });
  await call('Delete Todo', 'DELETE', `/todos/${todo._id}`, { token });
  await call('Todo without token (should fail)', 'GET', '/todos', { expect: 401 });

  console.log('\n--- User ---');
  await call('Get Profile', 'GET', '/users/profile', { token });
  await call('Update Profile', 'PATCH', '/users/profile', { token, body: { name: 'Check User Updated' } });
  const changed = await call('Change Password', 'PATCH', '/users/change-password', {
    token,
    body: { currentPassword: newPassword, newPassword: password, confirmPassword: password },
  });

  console.log('\n--- Admin ---');
  await User.create({ name: 'Admin', email: adminEmail, password, role: 'admin', isVerified: true });
  const adminLogin = await call('Admin Login', 'POST', '/auth/login', { body: { email: adminEmail, password } });
  const adminToken = adminLogin.accessToken;

  await call('Normal user on admin route (should fail)', 'GET', '/admin/users', { token: changed.accessToken, expect: 403 });
  await call('Get All Users', 'GET', '/admin/users?page=1&limit=10', { token: adminToken });
  await call('Deactivate User', 'PATCH', `/admin/users/${login.user._id}/deactivate`, { token: adminToken });
  await call('Login while deactivated (should fail)', 'POST', '/auth/login', { body: { email, password }, expect: 403 });
  await call('Activate User', 'PATCH', `/admin/users/${login.user._id}/activate`, { token: adminToken });
  await call('Login after activation', 'POST', '/auth/login', { body: { email, password } });
}

(async () => {
  let server;
  try {
    await connectDB(env.mongoUri, { dbName: 'todo_api_check' });
    server = app.listen(0);
    baseUrl = `http://localhost:${server.address().port}/api/v1`;
    await run();
  } catch (err) {
    console.error('\nCheck stopped:', err.message);
    results.push({ passed: false });
  } finally {
    if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    server?.close();
  }

  const failed = results.filter((r) => !r.passed).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})();
