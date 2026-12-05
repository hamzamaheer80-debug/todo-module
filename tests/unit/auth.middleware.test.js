jest.mock('../../src/models/User');

const jwt = require('jsonwebtoken');
const User = require('../../src/models/User');
const { jwt: config } = require('../../src/config/env');
const { protect, authorize } = require('../../src/middlewares/auth');
const { signAccessToken } = require('../../src/services/token.service');

const makeUser = (data = {}) => ({
  _id: '665f1c2e9b1e8a0012345678',
  role: 'user',
  isActive: true,
  isVerified: true,
  changedPasswordAfter: () => false,
  ...data,
});

const runProtect = (user, authorization) => {
  User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
  const req = { headers: { authorization } };
  return new Promise((resolve) => protect(req, {}, (err) => resolve({ err, req })));
};

test('rejects requests without a token', async () => {
  const { err } = await runProtect(null);
  expect(err.statusCode).toBe(401);
});

test('rejects an expired token', async () => {
  const token = jwt.sign({ id: '1', exp: Math.floor(Date.now() / 1000) - 5 }, config.secret);
  const { err } = await runProtect(makeUser(), `Bearer ${token}`);
  expect(err.message).toBe('Access token expired');
});

test('lets a valid user through', async () => {
  const user = makeUser();
  const { err, req } = await runProtect(user, `Bearer ${signAccessToken(user)}`);
  expect(err).toBeUndefined();
  expect(req.user).toBe(user);
});

test('blocks deactivated users', async () => {
  const user = makeUser({ isActive: false });
  const { err } = await runProtect(user, `Bearer ${signAccessToken(user)}`);
  expect(err.statusCode).toBe(403);
});

test('blocks tokens issued before a password change', async () => {
  const user = makeUser({ changedPasswordAfter: () => true });
  const { err } = await runProtect(user, `Bearer ${signAccessToken(user)}`);
  expect(err.statusCode).toBe(401);
});

test('authorize only allows the given roles', () => {
  const next = jest.fn();
  authorize('admin')({ user: { role: 'user' } }, {}, next);
  expect(next.mock.calls[0][0].statusCode).toBe(403);
});
