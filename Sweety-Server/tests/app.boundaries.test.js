const assert = require('node:assert/strict');
const { after, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';

const request = require('supertest');

const app = require('../src/app');
const { closeDatabase } = require('../src/config/database');

after(closeDatabase);

test('unknown routes use the standard error response', async () => {
  const response = await request(app).get('/api/does-not-exist');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, {
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'Route GET /api/does-not-exist was not found',
    },
  });
});

test('malformed JSON uses a safe validation response', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send('{"name":');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, {
    error: {
      code: 'INVALID_JSON',
      message: 'Request body contains invalid JSON',
    },
  });
});

test('request bodies larger than 100 KB are rejected', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ data: 'x'.repeat(101 * 1024) }));

  assert.equal(response.status, 413);
  assert.equal(response.body.error.code, 'PAYLOAD_TOO_LARGE');
});

test('configured origins receive CORS response headers', async () => {
  const response = await request(app)
    .get('/api/does-not-exist')
    .set('Origin', 'http://localhost:5173');

  assert.equal(
    response.headers['access-control-allow-origin'],
    'http://localhost:5173',
  );
  assert.equal(response.headers['access-control-allow-credentials'], 'true');
});
