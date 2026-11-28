const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';

const bcrypt = require('bcrypt');
const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('POST /api/auth/register creates a user with a hashed password', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'Demo User',
    email: 'DEMO@Example.com ',
    password: 'demo-password',
  });

  assert.equal(response.status, 201);
  assert.equal(response.body.data.user.name, 'Demo User');
  assert.equal(response.body.data.user.email, 'demo@example.com');
  assert.equal(response.body.data.user.password, undefined);
  assert.equal(response.body.data.user.password_hash, undefined);

  const result = await pool.query(
    'SELECT password_hash FROM users WHERE email = $1',
    ['demo@example.com'],
  );

  assert.equal(result.rowCount, 1);
  assert.notEqual(result.rows[0].password_hash, 'demo-password');
  assert.equal(
    await bcrypt.compare('demo-password', result.rows[0].password_hash),
    true,
  );
});

test('POST /api/auth/register rejects a duplicate email', async () => {
  const registration = {
    name: 'First User',
    email: 'same@example.com',
    password: 'first-password',
  };

  const firstResponse = await request(app)
    .post('/api/auth/register')
    .send(registration);
  const duplicateResponse = await request(app)
    .post('/api/auth/register')
    .send({
      ...registration,
      name: 'Second User',
      email: 'SAME@EXAMPLE.COM',
    });

  assert.equal(firstResponse.status, 201);
  assert.equal(duplicateResponse.status, 409);
  assert.deepEqual(duplicateResponse.body, {
    error: {
      code: 'EMAIL_ALREADY_EXISTS',
      message: 'An account with this email already exists',
    },
  });
});

test('POST /api/auth/register returns field-level validation errors', async () => {
  const response = await request(app).post('/api/auth/register').send({
    name: 'A',
    email: 'not-an-email',
    password: 'short',
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  assert.deepEqual(
    response.body.error.details.map(({ field }) => field),
    ['name', 'email', 'password'],
  );
});
