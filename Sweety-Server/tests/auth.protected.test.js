const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const bcrypt = require('bcrypt');
const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const credentials = {
  email: 'protected@example.com',
  password: 'correct-password',
};

const createUser = async () => {
  const passwordHash = await bcrypt.hash(credentials.password, 4);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    ['Protected User', credentials.email, passwordHash],
  );

  return result.rows[0];
};

const login = async () => {
  const response = await request(app).post('/api/auth/login').send(credentials);
  assert.equal(response.status, 200);
  return response.body.data.token;
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('GET /api/auth/me rejects a request without a token', async () => {
  const response = await request(app).get('/api/auth/me');

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    error: {
      code: 'AUTHENTICATION_REQUIRED',
      message: 'A valid Bearer token is required',
    },
  });
});

test('GET /api/auth/me rejects an invalid token', async () => {
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid-token');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'INVALID_TOKEN');
});

test('GET /api/auth/me returns the authenticated user', async () => {
  const user = await createUser();
  const token = await login();
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.user.id, user.id);
  assert.equal(response.body.data.user.email, user.email);
  assert.equal(response.body.data.user.password_hash, undefined);
});

test('POST /api/auth/logout revokes the session and blocks token reuse', async () => {
  const user = await createUser();
  const token = await login();
  const logoutResponse = await request(app)
    .post('/api/auth/logout')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(logoutResponse.status, 204);

  const sessionResult = await pool.query(
    `SELECT revoked_at
     FROM auth_sessions
     WHERE user_id = $1`,
    [user.id],
  );
  assert.equal(sessionResult.rowCount, 1);
  assert.ok(sessionResult.rows[0].revoked_at instanceof Date);

  const reuseResponse = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(reuseResponse.status, 401);
  assert.equal(reuseResponse.body.error.code, 'INVALID_TOKEN');
});
