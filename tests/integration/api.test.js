// Full API flow on an in-memory MongoDB. The first run downloads MongoDB (~100 MB).
process.env.SHOW_OTP_IN_RESPONSE = 'true';

const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const User = require('../../src/models/User');

jest.setTimeout(120000);

const api = request(app);
const PASSWORD = 'Password123';
let mongo;

async function createUser(email) {
  const signup = await api.post('/api/v1/auth/signup').send({ name: 'Test', email, password: PASSWORD });
  await api.post('/api/v1/auth/verify-account').send({ email, code: signup.body.data.code });
  const login = await api.post('/api/v1/auth/login').send({ email, password: PASSWORD });
  return login.body.data;
}

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await User.syncIndexes();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('auth', () => {
  const email = 'taha@example.com';

  test('signup, verify, login, refresh, logout', async () => {
    const signup = await api.post('/api/v1/auth/signup').send({ name: 'Taha', email, password: PASSWORD });
    expect(signup.status).toBe(201);
    expect(signup.body.data.user.password).toBeUndefined();

    expect((await api.post('/api/v1/auth/signup').send({ name: 'Taha', email, password: PASSWORD })).status).toBe(409);
    expect((await api.post('/api/v1/auth/login').send({ email, password: PASSWORD })).status).toBe(403);
    expect((await api.post('/api/v1/auth/resend-verification').send({ email })).status).toBe(429);

    const verify = await api.post('/api/v1/auth/verify-account').send({ email, code: signup.body.data.code });
    expect(verify.status).toBe(200);

    const login = await api.post('/api/v1/auth/login').send({ email, password: PASSWORD });
    expect(login.status).toBe(200);
    const { refreshToken } = login.body.data;

    const refresh = await api.post('/api/v1/auth/refresh-token').send({ refreshToken });
    expect(refresh.status).toBe(200);
    // the old token was rotated, using it again ends all sessions
    expect((await api.post('/api/v1/auth/refresh-token').send({ refreshToken })).status).toBe(401);
    expect((await api.post('/api/v1/auth/refresh-token').send({ refreshToken: refresh.body.data.refreshToken })).status).toBe(401);

    const again = await api.post('/api/v1/auth/login').send({ email, password: PASSWORD });
    expect((await api.post('/api/v1/auth/logout').send({ refreshToken: again.body.data.refreshToken })).status).toBe(200);
  });

  test('forgot and reset password', async () => {
    const forgot = await api.post('/api/v1/auth/forgot-password').send({ email });
    expect(forgot.status).toBe(200);

    const reset = await api.post('/api/v1/auth/reset-password').send({
      email,
      code: forgot.body.data.code,
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    });
    expect(reset.status).toBe(200);
    expect((await api.post('/api/v1/auth/login').send({ email, password: 'NewPassword123' })).status).toBe(200);
  });
});

describe('todos', () => {
  test('CRUD and ownership', async () => {
    const alice = (await createUser('alice@example.com')).accessToken;
    const bob = (await createUser('bob@example.com')).accessToken;

    const created = await api.post('/api/v1/todos').set('Authorization', `Bearer ${alice}`).send({ title: 'Write API' });
    expect(created.status).toBe(201);
    const id = created.body.data.todo._id;

    const list = await api.get('/api/v1/todos?search=write').set('Authorization', `Bearer ${alice}`);
    expect(list.body.data.todos).toHaveLength(1);
    expect(list.body.meta.total).toBe(1);

    expect((await api.get(`/api/v1/todos/${id}`).set('Authorization', `Bearer ${bob}`)).status).toBe(404);

    const updated = await api.patch(`/api/v1/todos/${id}`).set('Authorization', `Bearer ${alice}`).send({ status: 'completed' });
    expect(updated.body.data.todo.status).toBe('completed');

    expect((await api.delete(`/api/v1/todos/${id}`).set('Authorization', `Bearer ${alice}`)).status).toBe(200);
    expect((await api.get(`/api/v1/todos/${id}`).set('Authorization', `Bearer ${alice}`)).status).toBe(404);
  });
});

describe('user and admin', () => {
  test('profile, change password, admin activate/deactivate', async () => {
    const carol = await createUser('carol@example.com');
    const auth = { Authorization: `Bearer ${carol.accessToken}` };

    expect((await api.get('/api/v1/users/profile').set(auth)).body.data.user.email).toBe('carol@example.com');
    expect((await api.patch('/api/v1/users/profile').set(auth).send({ name: 'Carol' })).body.data.user.name).toBe('Carol');

    const changed = await api
      .patch('/api/v1/users/change-password')
      .set(auth)
      .send({ currentPassword: PASSWORD, newPassword: 'Another123', confirmPassword: 'Another123' });
    expect(changed.status).toBe(200);

    await User.create({ name: 'Admin', email: 'admin@example.com', password: PASSWORD, role: 'admin', isVerified: true });
    const admin = (await api.post('/api/v1/auth/login').send({ email: 'admin@example.com', password: PASSWORD })).body.data;
    const adminAuth = { Authorization: `Bearer ${admin.accessToken}` };

    expect((await api.get('/api/v1/admin/users').set({ Authorization: `Bearer ${changed.body.data.accessToken}` })).status).toBe(403);
    expect((await api.get('/api/v1/admin/users').set(adminAuth)).status).toBe(200);

    const id = carol.user._id;
    expect((await api.patch(`/api/v1/admin/users/${id}/deactivate`).set(adminAuth)).status).toBe(200);
    expect((await api.post('/api/v1/auth/login').send({ email: 'carol@example.com', password: 'Another123' })).status).toBe(403);
    expect((await api.patch(`/api/v1/admin/users/${id}/activate`).set(adminAuth)).status).toBe(200);
    expect((await api.patch(`/api/v1/admin/users/${admin.user._id}/deactivate`).set(adminAuth)).status).toBe(400);
  });
});
