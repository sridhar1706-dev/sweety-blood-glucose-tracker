const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');

const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const dateDaysFromToday = (days) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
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

const originalReading = {
  readingDate: dateDaysFromToday(-2),
  timeSlot: 'Morning (fasting)',
  glucoseValue: 95,
};

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('PUT /api/readings/:id updates an owned reading', async () => {
  const token = await createAccount('update@example.com');
  const reading = await addReading(token, originalReading);
  const update = {
    readingDate: dateDaysFromToday(-1),
    timeSlot: 'After breakfast',
    glucoseValue: 125,
  };

  const response = await request(app)
    .put(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send(update);

  assert.equal(response.status, 200);
  assert.equal(response.body.data.reading.id, reading.id);
  assert.equal(response.body.data.reading.reading_date, update.readingDate);
  assert.equal(response.body.data.reading.time_slot, update.timeSlot);
  assert.equal(response.body.data.reading.glucose_value, update.glucoseValue);
});

test('PUT /api/readings/:id enforces duplicate and future-date rules', async () => {
  const token = await createAccount('rules@example.com');
  const firstReading = await addReading(token, originalReading);
  await addReading(token, {
    ...originalReading,
    timeSlot: 'After lunch',
    glucoseValue: 130,
  });

  const duplicateResponse = await request(app)
    .put(`/api/readings/${firstReading.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      ...originalReading,
      timeSlot: 'After lunch',
      glucoseValue: 110,
    });
  const futureResponse = await request(app)
    .put(`/api/readings/${firstReading.id}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      ...originalReading,
      readingDate: dateDaysFromToday(1),
    });

  assert.equal(duplicateResponse.status, 409);
  assert.equal(duplicateResponse.body.error.code, 'DUPLICATE_READING');
  assert.equal(futureResponse.status, 400);
  assert.equal(futureResponse.body.error.code, 'FUTURE_READING_DATE');
});

test('DELETE /api/readings/:id removes an owned reading', async () => {
  const token = await createAccount('delete@example.com');
  const reading = await addReading(token, originalReading);
  const deleteResponse = await request(app)
    .delete(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${token}`);
  const getResponse = await request(app)
    .get(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${token}`);

  assert.equal(deleteResponse.status, 204);
  assert.equal(getResponse.status, 404);
  assert.equal(getResponse.body.error.code, 'READING_NOT_FOUND');
});

test('users cannot update or delete another user\'s reading', async () => {
  const ownerToken = await createAccount('owner@example.com');
  const reading = await addReading(ownerToken, originalReading);
  const otherToken = await createAccount('other@example.com');

  const updateResponse = await request(app)
    .put(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${otherToken}`)
    .send({ ...originalReading, glucoseValue: 200 });
  const deleteResponse = await request(app)
    .delete(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${otherToken}`);
  const ownerResponse = await request(app)
    .get(`/api/readings/${reading.id}`)
    .set('Authorization', `Bearer ${ownerToken}`);

  assert.equal(updateResponse.status, 404);
  assert.equal(deleteResponse.status, 404);
  assert.equal(ownerResponse.status, 200);
  assert.equal(ownerResponse.body.data.reading.glucose_value, 95);
});
