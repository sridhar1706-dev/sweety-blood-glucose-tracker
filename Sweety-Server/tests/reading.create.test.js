const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');
const { TIME_SLOTS } = require('../src/validation/reading.validation');

const today = new Date().toISOString().slice(0, 10);

const getFutureDate = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

const registerAndLogin = async () => {
  const credentials = {
    name: 'Reading User',
    email: 'reading@example.com',
    password: 'reading-password',
  };
  const registerResponse = await request(app)
    .post('/api/auth/register')
    .send(credentials);
  assert.equal(registerResponse.status, 201);

  const loginResponse = await request(app).post('/api/auth/login').send({
    email: credentials.email,
    password: credentials.password,
  });
  assert.equal(loginResponse.status, 200);

  return loginResponse.body.data.token;
};

const validReading = {
  readingDate: today,
  timeSlot: 'Morning (fasting)',
  glucoseValue: 105,
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('POST /api/readings requires authentication', async () => {
  const response = await request(app).post('/api/readings').send(validReading);

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('POST /api/readings creates a reading for the authenticated user', async () => {
  const token = await registerAndLogin();
  const response = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send(validReading);

  assert.equal(response.status, 201);
  assert.equal(response.body.data.reading.reading_date, today);
  assert.equal(response.body.data.reading.time_slot, validReading.timeSlot);
  assert.equal(
    response.body.data.reading.glucose_value,
    validReading.glucoseValue,
  );

  const result = await pool.query(
    `SELECT users.email
     FROM readings
     JOIN users ON users.id = readings.user_id
     WHERE readings.id = $1`,
    [response.body.data.reading.id],
  );
  assert.equal(result.rows[0].email, 'reading@example.com');
});

test('POST /api/readings rejects glucose values outside 40 to 600', async () => {
  const token = await registerAndLogin();

  for (const glucoseValue of [39, 601]) {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validReading, glucoseValue });

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  }
});

test('POST /api/readings rejects invalid dates and time slots', async () => {
  const token = await registerAndLogin();
  const invalidReadings = [
    { ...validReading, readingDate: '2026-02-30' },
    { ...validReading, timeSlot: 'Bedtime' },
  ];

  for (const reading of invalidReadings) {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send(reading);

    assert.equal(response.status, 400);
    assert.equal(response.body.error.code, 'VALIDATION_ERROR');
  }
});

test('POST /api/readings rejects a duplicate date and time slot', async () => {
  const token = await registerAndLogin();
  const firstResponse = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send(validReading);
  const duplicateResponse = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send(validReading);

  assert.equal(firstResponse.status, 201);
  assert.equal(duplicateResponse.status, 409);
  assert.equal(duplicateResponse.body.error.code, 'DUPLICATE_READING');
});

test('POST /api/readings prevents more than four readings per day', async () => {
  const token = await registerAndLogin();

  for (const [index, timeSlot] of TIME_SLOTS.entries()) {
    const response = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        readingDate: today,
        timeSlot,
        glucoseValue: 100 + index,
      });
    assert.equal(response.status, 201);
  }

  const fifthResponse = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...validReading, glucoseValue: 110 });

  assert.equal(fifthResponse.status, 409);
  assert.equal(fifthResponse.body.error.code, 'DUPLICATE_READING');

  const countResult = await pool.query('SELECT count(*) FROM readings');
  assert.equal(countResult.rows[0].count, '4');
});

test('POST /api/readings rejects future dates', async () => {
  const token = await registerAndLogin();
  const response = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ ...validReading, readingDate: getFutureDate() });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'FUTURE_READING_DATE');
});
