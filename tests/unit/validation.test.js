const validate = require('../../src/middlewares/validate');
const authSchema = require('../../src/validations/auth.validation');
const todoSchema = require('../../src/validations/todo.validation');
const userSchema = require('../../src/validations/user.validation');

const run = (schema, req) =>
  new Promise((resolve) => validate(schema)(req, {}, (err) => resolve({ err, req })));

test('signup cleans the body and lowercases email', async () => {
  const { err, req } = await run(authSchema.signup, {
    body: { name: ' Taha ', email: 'TAHA@Mail.com', password: 'Password123', role: 'admin' },
  });
  expect(err).toBeUndefined();
  expect(req.body).toEqual({ name: 'Taha', email: 'taha@mail.com', password: 'Password123' });
});

test('signup returns all field errors', async () => {
  const { err } = await run(authSchema.signup, { body: { name: 'T', email: 'bad', password: 'weak' } });
  expect(err.statusCode).toBe(400);
  expect([...new Set(err.errors.map((e) => e.field))].sort()).toEqual(['email', 'name', 'password']);
});

test('reset password needs matching passwords', async () => {
  const { err } = await run(authSchema.resetPassword, {
    body: { email: 'a@b.com', code: '123456', newPassword: 'Password123', confirmPassword: 'Other1234' },
  });
  expect(err.errors[0].field).toBe('confirmPassword');
});

test('todo update rejects bad id, bad status and empty body', async () => {
  const bad = await run(todoSchema.update, { params: { id: '12' }, body: { status: 'done' } });
  expect(bad.err.errors.map((e) => e.field).sort()).toEqual(['id', 'status']);

  const empty = await run(todoSchema.update, { params: { id: '665f1c2e9b1e8a0012345678' }, body: {} });
  expect(empty.err.statusCode).toBe(400);
});

test('todo list query gets defaults', async () => {
  const { req } = await run(todoSchema.list, { query: { page: '2' } });
  expect(req.query).toMatchObject({ page: 2, limit: 10, sortBy: 'createdAt', order: 'desc' });
});

test('change password must use a new password', async () => {
  const { err } = await run(userSchema.changePassword, {
    body: { currentPassword: 'Password123', newPassword: 'Password123', confirmPassword: 'Password123' },
  });
  expect(err.errors[0].field).toBe('newPassword');
});
