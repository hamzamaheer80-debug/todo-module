const STATUS = { type: 'string', enum: ['pending', 'in-progress', 'completed'] };

const jsonBody = (properties, required = [], example) => ({
  required: true,
  content: { 'application/json': { schema: { type: 'object', required, properties }, example } },
});

const str = { type: 'string' };
const secure = [{ bearerAuth: [] }];
const idParam = [{ name: 'id', in: 'path', required: true, schema: str }];
const pageParams = [
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
];

const res = (description) => ({ description });
const responses = (codes) =>
  Object.fromEntries(Object.entries(codes).map(([code, text]) => [code, res(text)]));

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Todo API',
    version: '1.0.0',
    description:
      'Authentication, user management and todo management API.\n\n' +
      'Login, copy `accessToken` from the response, then click **Authorize** and paste it.',
  },
  servers: [{ url: '/api/v1' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Todo: {
        type: 'object',
        properties: { _id: str, title: str, description: str, status: STATUS, user: str, createdAt: str, updatedAt: str },
      },
      User: {
        type: 'object',
        properties: {
          _id: str,
          name: str,
          email: str,
          role: { type: 'string', enum: ['user', 'admin'] },
          isVerified: { type: 'boolean' },
          isActive: { type: 'boolean' },
        },
      },
    },
  },
  tags: [{ name: 'Auth' }, { name: 'Todos' }, { name: 'User' }, { name: 'Admin' }],
  paths: {
    '/auth/signup': {
      post: {
        tags: ['Auth'],
        summary: 'Create account',
        requestBody: jsonBody({ name: str, email: str, password: str }, ['name', 'email', 'password'], {
          name: 'Taha Akbar',
          email: 'taha@example.com',
          password: 'Password123',
        }),
        responses: responses({ 201: 'Account created, code emailed', 400: 'Validation failed', 409: 'Email already registered' }),
      },
    },
    '/auth/verify-account': {
      post: {
        tags: ['Auth'],
        summary: 'Verify account with the 6-digit code',
        requestBody: jsonBody({ email: str, code: str }, ['email', 'code'], { email: 'taha@example.com', code: '123456' }),
        responses: responses({ 200: 'Account verified', 400: 'Invalid or expired code' }),
      },
    },
    '/auth/resend-verification': {
      post: {
        tags: ['Auth'],
        summary: 'Resend verification code',
        requestBody: jsonBody({ email: str }, ['email'], { email: 'taha@example.com' }),
        responses: responses({ 200: 'Code sent', 400: 'Already verified', 404: 'Account not found', 429: 'Wait 60s' }),
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login',
        requestBody: jsonBody({ email: str, password: str }, ['email', 'password'], {
          email: 'taha@example.com',
          password: 'Password123',
        }),
        responses: responses({ 200: 'Returns user, accessToken and refreshToken', 401: 'Wrong credentials', 403: 'Not verified or deactivated' }),
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Send password reset code',
        requestBody: jsonBody({ email: str }, ['email'], { email: 'taha@example.com' }),
        responses: responses({ 200: 'Reset code sent if the email exists' }),
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Reset password with the code',
        requestBody: jsonBody(
          { email: str, code: str, newPassword: str, confirmPassword: str },
          ['email', 'code', 'newPassword', 'confirmPassword'],
          { email: 'taha@example.com', code: '123456', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' }
        ),
        responses: responses({ 200: 'Password reset', 400: 'Invalid code or validation failed' }),
      },
    },
    '/auth/refresh-token': {
      post: {
        tags: ['Auth'],
        summary: 'Get new tokens using the refresh token',
        requestBody: jsonBody({ refreshToken: str }, ['refreshToken']),
        responses: responses({ 200: 'New accessToken and refreshToken', 401: 'Invalid, expired or already used token' }),
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout',
        requestBody: jsonBody({ refreshToken: str }, ['refreshToken']),
        responses: responses({ 200: 'Logged out' }),
      },
    },

    '/todos': {
      post: {
        tags: ['Todos'],
        summary: 'Create todo',
        security: secure,
        requestBody: jsonBody({ title: str, description: str, status: STATUS }, ['title'], {
          title: 'Finish assignment',
          description: 'Backend APIs',
          status: 'pending',
        }),
        responses: responses({ 201: 'Todo created', 400: 'Validation failed', 401: 'Unauthorized' }),
      },
      get: {
        tags: ['Todos'],
        summary: 'Get all my todos',
        security: secure,
        parameters: [
          ...pageParams,
          { name: 'status', in: 'query', schema: STATUS },
          { name: 'search', in: 'query', schema: str },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['createdAt', 'updatedAt', 'title', 'status'] } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
        ],
        responses: responses({ 200: 'List of todos with pagination meta', 401: 'Unauthorized' }),
      },
    },
    '/todos/{id}': {
      parameters: idParam,
      get: {
        tags: ['Todos'],
        summary: 'Get todo by id',
        security: secure,
        responses: responses({ 200: 'Todo', 400: 'Invalid id', 404: 'Todo not found' }),
      },
      patch: {
        tags: ['Todos'],
        summary: 'Update todo',
        security: secure,
        requestBody: jsonBody({ title: str, description: str, status: STATUS }, [], { status: 'completed' }),
        responses: responses({ 200: 'Todo updated', 400: 'Validation failed', 404: 'Todo not found' }),
      },
      delete: {
        tags: ['Todos'],
        summary: 'Delete todo',
        security: secure,
        responses: responses({ 200: 'Todo deleted', 404: 'Todo not found' }),
      },
    },

    '/users/profile': {
      get: {
        tags: ['User'],
        summary: 'Get my profile',
        security: secure,
        responses: responses({ 200: 'Profile', 401: 'Unauthorized' }),
      },
      patch: {
        tags: ['User'],
        summary: 'Update my profile',
        security: secure,
        requestBody: jsonBody({ name: str }, ['name'], { name: 'Taha Akbar' }),
        responses: responses({ 200: 'Profile updated', 400: 'Validation failed' }),
      },
    },
    '/users/change-password': {
      patch: {
        tags: ['User'],
        summary: 'Change password',
        security: secure,
        requestBody: jsonBody(
          { currentPassword: str, newPassword: str, confirmPassword: str },
          ['currentPassword', 'newPassword', 'confirmPassword'],
          { currentPassword: 'Password123', newPassword: 'NewPassword123', confirmPassword: 'NewPassword123' }
        ),
        responses: responses({ 200: 'Password changed, new tokens returned', 400: 'Wrong current password' }),
      },
    },

    '/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'Get all users',
        security: secure,
        parameters: [
          ...pageParams,
          { name: 'search', in: 'query', schema: str },
          { name: 'role', in: 'query', schema: { type: 'string', enum: ['user', 'admin'] } },
          { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
          { name: 'isVerified', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: responses({ 200: 'List of users', 403: 'Admin only' }),
      },
    },
    '/admin/users/{id}/activate': {
      parameters: idParam,
      patch: {
        tags: ['Admin'],
        summary: 'Activate user',
        security: secure,
        responses: responses({ 200: 'User activated', 400: 'Already active', 404: 'User not found' }),
      },
    },
    '/admin/users/{id}/deactivate': {
      parameters: idParam,
      patch: {
        tags: ['Admin'],
        summary: 'Deactivate user',
        security: secure,
        responses: responses({ 200: 'User deactivated', 400: 'Already inactive or own account', 404: 'User not found' }),
      },
    },
  },
};
