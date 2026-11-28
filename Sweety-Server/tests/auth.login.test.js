const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');
const {
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
  hashTokenId,
} = require('../src/utils/token');

const createUser = async () => {
  const passwordHash = await bcrypt.hash('correct-password', 4);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email`,
    ['Login User', 'login@example.com', passwordHash],
  );

  return result.rows[0];
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('POST /api/auth/login returns a verifiable JWT and creates a session', async () => {
  const user = await createUser();
  const response = await request(app).post('/api/auth/login').send({
    email: 'LOGIN@EXAMPLE.COM',
    password: 'correct-password',
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.user.id, user.id);
  assert.equal(response.body.data.user.email, 'login@example.com');
  assert.equal(response.body.data.user.password_hash, undefined);
  assert.equal(typeof response.body.data.token, 'string');

  const payload = jwt.verify(
    response.body.data.token,
    process.env.JWT_SECRET,
    {
      algorithms: ['HS256'],
      audience: TOKEN_AUDIENCE,
      issuer: TOKEN_ISSUER,
    },
  );

  assert.equal(payload.sub, user.id);
  assert.equal(typeof payload.jti, 'string');

  const sessionResult = await pool.query(
    `SELECT token_id_hash, expires_at, revoked_at
     FROM auth_sessions
     WHERE user_id = $1`,
    [user.id],
  );

  assert.equal(sessionResult.rowCount, 1);
  assert.equal(sessionResult.rows[0].token_id_hash, hashTokenId(payload.jti));
  assert.equal(sessionResult.rows[0].revoked_at, null);
  assert.equal(
    new Date(response.body.data.expiresAt).getTime(),
    sessionResult.rows[0].expires_at.getTime(),
  );
});

test('POST /api/auth/login rejects an incorrect password without a session', async () => {
  await createUser();
  const response = await request(app).post('/api/auth/login').send({
    email: 'login@example.com',
    password: 'incorrect-password',
  });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    error: {
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect',
    },
  });

  const sessionResult = await pool.query('SELECT count(*) FROM auth_sessions');
  assert.equal(sessionResult.rows[0].count, '0');
});

test('POST /api/auth/login does not reveal an unknown email', async () => {
  const response = await request(app).post('/api/auth/login').send({
    email: 'missing@example.com',
    password: 'incorrect-password',
  });

  assert.equal(response.status, 401);
  assert.deepEqual(response.body, {
    error: {
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is incorrect',
    },
  });
});
