const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const selectedMonth = (() => {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() - 1);
  return date.toISOString().slice(0, 7);
})();
const selectedDate = `${selectedMonth}-20`;
const startDate = `${selectedMonth}-01`;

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

test('GET /api/reports/month-to-date uses the correct inclusive period', async () => {
  const token = await createAccount('month-to-date@example.com');
  await addReading(token, `${selectedMonth}-01`, 80, 'Morning (fasting)');
  await addReading(token, `${selectedMonth}-10`, 110, 'After breakfast');
  await addReading(token, `${selectedMonth}-20`, 150, 'After lunch');
  await addReading(token, `${selectedMonth}-21`, 500, 'After dinner');

  const response = await request(app)
    .get(`/api/reports/month-to-date?date=${selectedDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.period, {
    startDate,
    endDate: selectedDate,
  });
  assert.deepEqual(response.body.data.summary, {
    highest: 150,
    lowest: 80,
    average: 113.3,
    total: 3,
  });
});

test('GET /api/reports/month-to-date handles no readings', async () => {
  const token = await createAccount('empty-month-to-date@example.com');
  const response = await request(app)
    .get(`/api/reports/month-to-date?date=${selectedDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: null,
    lowest: null,
    average: null,
    total: 0,
  });
});

test('GET /api/reports/month-to-date isolates authenticated users', async () => {
  const firstToken = await createAccount('mtd-first@example.com');
  await addReading(firstToken, startDate, 500, 'Morning (fasting)');
  const secondToken = await createAccount('mtd-second@example.com');
  await addReading(secondToken, startDate, 100, 'Morning (fasting)');

  const response = await request(app)
    .get(`/api/reports/month-to-date?date=${selectedDate}`)
    .set('Authorization', `Bearer ${secondToken}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.summary, {
    highest: 100,
    lowest: 100,
    average: 100,
    total: 1,
  });
});
