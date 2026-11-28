const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const dateDaysAgo = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

const createAccount = async (email) => {
  const password = 'reading-password';
  const registerResponse = await request(app).post('/api/auth/register').send({
    name: 'Reading User',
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

const addReading = async (token, reading) => {
  const response = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send(reading);
  assert.equal(response.status, 201);
  return response.body.data.reading;
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('GET /api/readings returns sorted paginated readings', async () => {
  const token = await createAccount('list@example.com');
  const olderDate = dateDaysAgo(2);
  const newerDate = dateDaysAgo(1);

  await addReading(token, {
    readingDate: olderDate,
    timeSlot: 'After dinner',
    glucoseValue: 130,
  });
  await addReading(token, {
    readingDate: newerDate,
    timeSlot: 'After lunch',
    glucoseValue: 120,
  });
  await addReading(token, {
    readingDate: newerDate,
    timeSlot: 'Morning (fasting)',
    glucoseValue: 90,
  });

  const firstPage = await request(app)
    .get('/api/readings?page=1&limit=2')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(firstPage.status, 200);
  assert.deepEqual(
    firstPage.body.data.readings.map(({ reading_date, time_slot }) => [
      reading_date,
      time_slot,
    ]),
    [
      [newerDate, 'Morning (fasting)'],
      [newerDate, 'After lunch'],
    ],
  );
  assert.deepEqual(firstPage.body.data.pagination, {
    page: 1,
    limit: 2,
    total: 3,
    totalPages: 2,
  });

  const secondPage = await request(app)
    .get('/api/readings?page=2&limit=2')
    .set('Authorization', `Bearer ${token}`);
  assert.equal(secondPage.body.data.readings[0].reading_date, olderDate);
});

test('GET /api/readings filters by date', async () => {
  const token = await createAccount('filter@example.com');
  const selectedDate = dateDaysAgo(3);

  await addReading(token, {
    readingDate: selectedDate,
    timeSlot: 'Morning (fasting)',
    glucoseValue: 92,
  });
  await addReading(token, {
    readingDate: dateDaysAgo(2),
    timeSlot: 'Morning (fasting)',
    glucoseValue: 95,
  });

  const response = await request(app)
    .get(`/api/readings?date=${selectedDate}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.readings.length, 1);
  assert.equal(response.body.data.readings[0].reading_date, selectedDate);
  assert.equal(response.body.data.pagination.total, 1);
});

test('GET /api/readings/:id returns an owned reading', async () => {
  const token = await createAccount('single@example.com');
  const reading = await addReading(token, {
    readingDate: dateDaysAgo(1),
    timeSlot: 'After breakfast',
    glucoseValue: 125,
  });

  const response = await request(app)
    .get(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.reading, reading);
});

test('reading retrieval isolates users', async () => {
  const firstToken = await createAccount('first@example.com');
  const firstReading = await addReading(firstToken, {
    readingDate: dateDaysAgo(1),
    timeSlot: 'After dinner',
    glucoseValue: 140,
  });
  const secondToken = await createAccount('second@example.com');

  const listResponse = await request(app)
    .get('/api/readings')
    .set('Authorization', `Bearer ${secondToken}`);
  const singleResponse = await request(app)
    .get(`/api/readings/${firstReading.id}`)
    .set('Authorization', `Bearer ${secondToken}`);

  assert.equal(listResponse.status, 200);
  assert.deepEqual(listResponse.body.data.readings, []);
  assert.equal(singleResponse.status, 404);
  assert.equal(singleResponse.body.error.code, 'READING_NOT_FOUND');
});

test('GET /api/readings validates filters and IDs', async () => {
  const token = await createAccount('validation@example.com');
  const invalidDateResponse = await request(app)
    .get('/api/readings?date=2026-02-30')
    .set('Authorization', `Bearer ${token}`);
  const invalidIdResponse = await request(app)
    .get('/api/readings/not-a-number')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(invalidDateResponse.status, 400);
  assert.equal(invalidDateResponse.body.error.code, 'VALIDATION_ERROR');
  assert.equal(invalidIdResponse.status, 400);
  assert.equal(invalidIdResponse.body.error.code, 'VALIDATION_ERROR');
});
