const request = require('supertest');
const app = require('../../src/app');

test('GET /api/v1/health', async () => {
  const res = await request(app).get('/api/v1/health');
  expect(res.status).toBe(200);
});

test('unknown route returns 404', async () => {
  const res = await request(app).get('/api/v1/nothing');
  expect(res.status).toBe(404);
  expect(res.body.success).toBe(false);
});

test('invalid JSON returns 400', async () => {
  const res = await request(app).post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{"a":');
  expect(res.status).toBe(400);
});

test('validation errors return 400 with details', async () => {
  const res = await request(app).post('/api/v1/auth/signup').send({ email: 'x' });
  expect(res.status).toBe(400);
  expect(res.body.errors.length).toBeGreaterThan(0);
});

test('operator injection in login is rejected', async () => {
  const res = await request(app).post('/api/v1/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
  expect(res.status).toBe(400);
});

test.each(['/api/v1/todos', '/api/v1/users/profile', '/api/v1/admin/users'])('%s needs a token', async (url) => {
  expect((await request(app).get(url)).status).toBe(401);
});

test('swagger docs load', async () => {
  expect((await request(app).get('/api-docs/')).status).toBe(200);
});
