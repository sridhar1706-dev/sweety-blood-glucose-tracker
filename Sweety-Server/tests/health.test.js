const assert = require('node:assert/strict');
const { after, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';

const request = require('supertest');

const app = require('../src/app');
const { closeDatabase } = require('../src/config/database');

after(closeDatabase);

test('GET /api/health reports API and database health without authentication', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.data.status, 'ok');
  assert.equal(response.body.data.service, 'sweety-api');
  assert.equal(response.body.data.database, 'connected');
  assert.equal(typeof response.body.data.checkedAt, 'string');
  assert.equal(typeof response.body.data.uptimeSeconds, 'number');
});
