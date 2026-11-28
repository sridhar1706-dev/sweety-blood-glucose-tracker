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
const { calculateAnalysis, resolvePeriod } = require('../src/ai/modules/glucose-analysis.service');

const createAccount = async (email) => {
  const password = 'TestPassword123!';
  await request(app).post('/api/auth/register').send({ name: 'Analyzer User', email, password });
  const login = await request(app).post('/api/auth/login').send({ email, password });
  return login.body.data.token;
};
const auth = (token) => ({ Authorization: `Bearer ${token}` });
const addReading = (token, readingDate, timeSlot, glucoseValue) => request(app)
  .post('/api/readings').set(auth(token)).send({ readingDate, timeSlot, glucoseValue });

beforeEach(async () => { await pool.query('DELETE FROM users'); });
after(async () => { await pool.query('DELETE FROM users'); await closeDatabase(); });

test('deterministic analysis calculates summaries, trend, slots, and completeness', () => {
  const analysis = calculateAnalysis({
    period: 'weekly',
    range: { startDate: '2026-11-01', endDate: '2026-11-07', dayCount: 7 },
    readings: [
      { reading_date: '2026-11-01', time_slot: 'Morning (fasting)', glucose_value: 90 },
      { reading_date: '2026-11-01', time_slot: 'After dinner', glucose_value: 130 },
      { reading_date: '2026-11-07', time_slot: 'Morning (fasting)', glucose_value: 110 },
      { reading_date: '2026-11-07', time_slot: 'After dinner', glucose_value: 150 },
    ],
  });
  assert.deepEqual(analysis.summary, { count: 4, average: 120, highest: 150, lowest: 90 });
  assert.equal(analysis.trend.averageChange, 20);
  assert.equal(analysis.trend.direction, 'higher-later');
  assert.equal(analysis.timeSlots[0].average, 100);
  assert.equal(analysis.tracking.completenessPercent, 14.3);
});

test('period resolver supports daily, weekly, monthly, recent, and bounded ranges', () => {
  assert.deepEqual(resolvePeriod({ period: 'daily', date: '2026-11-28' }), { startDate: '2026-11-28', endDate: '2026-11-28', dayCount: 1 });
  assert.deepEqual(resolvePeriod({ period: 'weekly', date: '2026-11-28' }), { startDate: '2026-11-22', endDate: '2026-11-28', dayCount: 7 });
  assert.deepEqual(resolvePeriod({ period: 'monthly', date: '2026-11-28' }), { startDate: '2026-11-01', endDate: '2026-11-28', dayCount: 28 });
  assert.deepEqual(resolvePeriod({ period: 'range', dateFrom: '2026-11-01', dateTo: '2026-11-03' }), { startDate: '2026-11-01', endDate: '2026-11-03', dayCount: 3 });
});

test('analyzer API returns verified daily statistics and mock interpretation', async () => {
  const token = await createAccount('analyzer-daily@example.com');
  await addReading(token, '2025-11-28', 'Morning (fasting)', 90);
  await addReading(token, '2025-11-28', 'After breakfast', 130);
  const response = await request(app)
    .get('/api/ai/analyzer?period=daily&date=2025-11-28')
    .set(auth(token));

  assert.equal(response.status, 200);
  assert.deepEqual(response.body.data.analysis.summary, { count: 2, average: 110, highest: 130, lowest: 90 });
  assert.equal(response.body.data.analysis.tracking.completenessPercent, 50);
  assert.equal(response.body.data.interpretation.isMock, true);
  assert.match(response.body.data.interpretation.content, /verified backend statistics/);
});

test('analyzer supports weekly, monthly, range, and time-slot analysis', async () => {
  const token = await createAccount('analyzer-periods@example.com');
  await addReading(token, '2025-11-20', 'Morning (fasting)', 80);
  await addReading(token, '2025-11-22', 'After lunch', 120);
  await addReading(token, '2025-11-28', 'Morning (fasting)', 100);

  const weekly = await request(app).get('/api/ai/analyzer?period=weekly&date=2025-11-28').set(auth(token));
  const monthly = await request(app).get('/api/ai/analyzer?period=monthly&date=2025-11-28').set(auth(token));
  const range = await request(app).get('/api/ai/analyzer?period=range&dateFrom=2025-11-20&dateTo=2025-11-22').set(auth(token));

  assert.equal(weekly.body.data.analysis.summary.count, 2);
  assert.equal(monthly.body.data.analysis.summary.count, 3);
  assert.equal(range.body.data.analysis.summary.count, 2);
  assert.equal(monthly.body.data.analysis.timeSlots.find(({ timeSlot }) => timeSlot === 'Morning (fasting)').count, 2);
});

test('analyzer handles empty and insufficient data without fabrication', async () => {
  const token = await createAccount('analyzer-empty@example.com');
  const empty = await request(app).get('/api/ai/analyzer?period=daily&date=2025-11-28').set(auth(token));
  assert.deepEqual(empty.body.data.analysis.summary, { count: 0, average: null, highest: null, lowest: null });
  assert.equal(empty.body.data.analysis.trend.direction, 'insufficient-data');
  assert.match(empty.body.data.interpretation.content, /no recorded readings/i);
});

test('analyzer isolates users', async () => {
  const tokenA = await createAccount('analyzer-a@example.com');
  const tokenB = await createAccount('analyzer-b@example.com');
  await addReading(tokenA, '2025-11-28', 'Morning (fasting)', 91);
  await addReading(tokenB, '2025-11-28', 'Morning (fasting)', 222);
  const response = await request(app).get('/api/ai/analyzer?period=daily&date=2025-11-28').set(auth(tokenA));
  assert.deepEqual(response.body.data.analysis.summary, { count: 1, average: 91, highest: 91, lowest: 91 });
});

test('analyzer requires authentication and validates dates and range size', async () => {
  const token = await createAccount('analyzer-validation@example.com');
  assert.equal((await request(app).get('/api/ai/analyzer')).status, 401);
  assert.equal((await request(app).get('/api/ai/analyzer?period=range&dateFrom=2025-01-01').set(auth(token))).status, 400);
  assert.equal((await request(app).get('/api/ai/analyzer?period=range&dateFrom=2025-02-01&dateTo=2025-01-01').set(auth(token))).status, 400);
  assert.equal((await request(app).get('/api/ai/analyzer?period=daily&date=2999-01-01').set(auth(token))).status, 400);
  assert.equal((await request(app).get('/api/ai/analyzer?period=range&dateFrom=2020-01-01&dateTo=2025-01-01').set(auth(token))).status, 400);
});
