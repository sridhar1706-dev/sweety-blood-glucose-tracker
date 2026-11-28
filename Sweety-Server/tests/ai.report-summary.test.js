const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.AI_RATE_LIMIT_MAX_REQUESTS = '100';
process.env.AI_MAX_DAILY_REQUESTS_PER_USER = '100';

const request = require('supertest');
const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');

const createAccount = async (email) => {
  const password = 'TestPassword123!';
  await request(app).post('/api/auth/register').send({ name: 'Report User', email, password });
  return (await request(app).post('/api/auth/login').send({ email, password })).body.data.token;
};
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const addReading = (token, readingDate, timeSlot, glucoseValue) => request(app)
  .post('/api/readings').set(auth(token)).send({ readingDate, timeSlot, glucoseValue });

beforeEach(async () => { await pool.query('DELETE FROM users'); });
after(async () => { await pool.query('DELETE FROM users'); await closeDatabase(); });

test('AI daily summary preserves verified report values and details', async () => {
  const token = await createAccount('ai-report-daily@example.com');
  await addReading(token, '2025-10-15', 'Morning (fasting)', 91);
  await addReading(token, '2025-10-15', 'After dinner', 131);

  const response = await request(app)
    .get('/api/ai/report-summary?type=daily&date=2025-10-15').set(auth(token));

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.report.summary, {
    highest: 131, lowest: 91, average: 111, total: 2,
  });
  assert.equal(response.body.data.report.readings.length, 2);
  assert.equal(response.body.data.interpretation.isMock, true);
  assert.match(response.body.data.interpretation.content, /verified backend totals/);
});

test('AI month-to-date and previous-month summaries use the existing calendar contracts', async () => {
  const token = await createAccount('ai-report-months@example.com');
  await addReading(token, '2025-09-10', 'Morning (fasting)', 80);
  await addReading(token, '2025-10-01', 'Morning (fasting)', 100);
  await addReading(token, '2025-10-15', 'After lunch', 120);

  const monthToDate = await request(app)
    .get('/api/ai/report-summary?type=month-to-date&date=2025-10-15').set(auth(token));
  const previousMonth = await request(app)
    .get('/api/ai/report-summary?type=monthly&date=2025-10-15').set(auth(token));

  assert.deepEqual(monthToDate.body.data.report.period, { startDate: '2025-10-01', endDate: '2025-10-15' });
  assert.deepEqual(monthToDate.body.data.report.summary, { highest: 120, lowest: 100, average: 110, total: 2 });
  assert.deepEqual(previousMonth.body.data.report.period, { startDate: '2025-09-01', endDate: '2025-09-30' });
  assert.deepEqual(previousMonth.body.data.report.summary, { highest: 80, lowest: 80, average: 80, total: 1 });
});

test('AI report summary handles empty periods without fabricated statistics', async () => {
  const token = await createAccount('ai-report-empty@example.com');
  const response = await request(app)
    .get('/api/ai/report-summary?type=daily&date=2025-08-01').set(auth(token));

  assert.deepEqual(response.body.data.report.summary, {
    highest: null, lowest: null, average: null, total: 0,
  });
  assert.match(response.body.data.interpretation.content, /no readings/i);
});

test('AI report summary isolates users and validates authentication and query input', async () => {
  const tokenA = await createAccount('ai-report-a@example.com');
  const tokenB = await createAccount('ai-report-b@example.com');
  await addReading(tokenA, '2025-07-01', 'Morning (fasting)', 90);
  await addReading(tokenB, '2025-07-01', 'Morning (fasting)', 250);

  const isolated = await request(app)
    .get('/api/ai/report-summary?type=daily&date=2025-07-01').set(auth(tokenA));
  assert.deepEqual(isolated.body.data.report.summary, { highest: 90, lowest: 90, average: 90, total: 1 });
  assert.equal((await request(app).get('/api/ai/report-summary?type=daily&date=2025-07-01')).status, 401);
  assert.equal((await request(app).get('/api/ai/report-summary?type=unknown&date=2025-07-01').set(auth(tokenA))).status, 400);
  assert.equal((await request(app).get('/api/ai/report-summary?type=daily&date=2999-01-01').set(auth(tokenA))).status, 400);
});
