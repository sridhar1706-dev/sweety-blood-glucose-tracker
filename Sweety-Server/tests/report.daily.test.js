const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const reportDate = (() => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
})();

const createAccount = async (email) => {
  const password = 'report-password';
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Report User',
    email,
    password,
  });
  assert.equal(registerResponse.status, 201);

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password,
  });
  assert.equal(loginResponse.status, 200);
  return loginResponse.body.data.token;
};

const addReading = async (token, timeSlot, glucoseValue) => {
  const response = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ readingDate: reportDate, timeSlot, glucoseValue });
  assert.equal(response.status, 201);
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('GET /api/reports/daily returns accurate statistics and ordered readings', async () => {
  const token = await createAccount('daily@example.com');
  await addReading(token, 'After dinner', 110);
  await addReading(token, 'After lunch', 140);
  await addReading(token, 'Morning (fasting)', 90);
  await addReading(token, 'After breakfast', 125);

  const response = await request(app)
    .get(`/api/reports/daily?date=${reportDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.date, reportDate);
  assert.deepEqual(response.body.data.summary, {
    highest: 140,
    lowest: 90,
    average: 116.3,
    total: 4,
  });
  assert.deepEqual(
    response.body.data.readings.map(({ time_slot }) => time_slot),
    [
      'Morning (fasting)',
      'After breakfast',
      'After lunch',
      'After dinner',
    ],
  );
});

test('GET /api/reports/daily returns an empty report', async () => {
  const token = await createAccount('empty@example.com');
  const response = await request(app)
    .get(`/api/reports/daily?date=${reportDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: null,
    lowest: null,
    average: null,
    total: 0,
  });
  assert.deepEqual(response.body.data.readings, []);
});

test('GET /api/reports/daily only includes the authenticated user', async () => {
  const firstToken = await createAccount('daily-first@example.com');
  await addReading(firstToken, 'Morning (fasting)', 500);
  const secondToken = await createAccount('daily-second@example.com');
  await addReading(secondToken, 'Morning (fasting)', 100);

  const response = await request(app)
    .get(`/api/reports/daily?date=${reportDate}`)
    .set('Authorization', `Bearer ${secondToken}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: 100,
    lowest: 100,
    average: 100,
    total: 1,
  });
});

test('GET /api/reports/daily validates the report date', async () => {
  const token = await createAccount('daily-validation@example.com');
  const response = await request(app)
    .get('/api/reports/daily?date=2026-02-30')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});
