const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const toIsoDate = (date) => date.toISOString().slice(0, 10);
const selectedDate = toIsoDate(new Date());
const selectedYear = Number(selectedDate.slice(0, 4));
const selectedMonth = Number(selectedDate.slice(5, 7));
const previousStart = toIsoDate(
  new Date(Date.UTC(selectedYear, selectedMonth - 2, 1)),
);
const previousEnd = toIsoDate(
  new Date(Date.UTC(selectedYear, selectedMonth - 1, 0)),
);
const previousMiddle = `${previousStart.slice(0, 8)}15`;
const selectedMonthStart = `${selectedDate.slice(0, 7)}-01`;
const beforePreviousMonth = toIsoDate(
  new Date(Date.UTC(selectedYear, selectedMonth - 2, 0)),
);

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

const addReading = async (token, readingDate, glucoseValue, timeSlot) => {
  const response = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ readingDate, glucoseValue, timeSlot });
  assert.equal(response.status, 201);
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('GET /api/reports/monthly covers the complete previous month', async () => {
  const token = await createAccount('monthly@example.com');
  await addReading(token, previousStart, 75, 'Morning (fasting)');
  await addReading(token, previousMiddle, 100, 'After breakfast');
  await addReading(token, previousEnd, 151, 'After dinner');
  await addReading(token, beforePreviousMonth, 500, 'After lunch');
  await addReading(token, selectedMonthStart, 450, 'After lunch');

  const response = await request(app)
    .get(`/api/reports/monthly?date=${selectedDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.period, {
    startDate: previousStart,
    endDate: previousEnd,
  });
  assert.deepEqual(response.body.data.summary, {
    highest: 151,
    lowest: 75,
    average: 108.7,
    total: 3,
  });
});

test('GET /api/reports/monthly handles an empty previous month', async () => {
  const token = await createAccount('empty-monthly@example.com');
  const response = await request(app)
    .get(`/api/reports/monthly?date=${selectedDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: null,
    lowest: null,
    average: null,
    total: 0,
  });
});

test('GET /api/reports/monthly isolates authenticated users', async () => {
  const firstToken = await createAccount('monthly-first@example.com');
  await addReading(firstToken, previousStart, 500, 'Morning (fasting)');
  const secondToken = await createAccount('monthly-second@example.com');
  await addReading(secondToken, previousStart, 100, 'Morning (fasting)');

  const response = await request(app)
    .get(`/api/reports/monthly?date=${selectedDate}`)
    .set('Authorization', `Bearer ${secondToken}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: 100,
    lowest: 100,
    average: 100,
    total: 1,
  });
});

test('previous-month calculation handles a January reference date', async () => {
  const token = await createAccount('year-boundary@example.com');
  const response = await request(app)
    .get('/api/reports/monthly?date=2026-01-15')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.period, {
    startDate: '2025-12-01',
    endDate: '2025-12-31',
  });
});
