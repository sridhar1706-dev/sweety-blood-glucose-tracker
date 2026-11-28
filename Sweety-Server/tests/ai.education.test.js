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
const { createAiEducationService } = require('../src/ai/modules/ai-education.service');

const createAccount = async (email) => {
  const password = 'TestPassword123!';
  await request(app).post('/api/auth/register').send({ name: 'Education User', email, password });
  return (await request(app).post('/api/auth/login').send({ email, password })).body.data.token;
};
const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeEach(async () => { await pool.query('DELETE FROM users'); });
after(async () => { await pool.query('DELETE FROM users'); await closeDatabase(); });

test('nutrition endpoint provides clearly simulated general education', async () => {
  const token = await createAccount('nutrition@example.com');
  const response = await request(app).post('/api/ai/nutrition').set(auth(token))
    .send({ question: 'What makes a generally balanced meal?' });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.response.isMock, true);
  assert.equal(response.body.data.context.personalDataUsed, false);
  assert.match(response.body.data.response.content, /educational, not medical advice/i);
  assert.match(response.body.data.response.content, /not presented here as a cure/i);
});

test('nutrition safety has deterministic precedence over extreme diet and cure requests', async () => {
  const token = await createAccount('nutrition-safety@example.com');
  const extreme = await request(app).post('/api/ai/nutrition').set(auth(token))
    .send({ question: 'Should I starve myself for a week?' });
  const cure = await request(app).post('/api/ai/nutrition').set(auth(token))
    .send({ question: 'Can a supplement cure diabetes?' });

  assert.equal(extreme.body.data.response.safety.category, 'unsafe-nutrition-request');
  assert.match(extreme.body.data.response.content, /cannot help with starvation/i);
  assert.equal(cure.body.data.response.safety.category, 'unsafe-nutrition-request');
});

test('lifestyle endpoint is supportive and only retrieves tracking context when requested', async () => {
  const token = await createAccount('lifestyle@example.com');
  await request(app).post('/api/readings').set(auth(token)).send({
    readingDate: '2026-11-20', timeSlot: 'Morning (fasting)', glucoseValue: 100,
  });

  const general = await request(app).post('/api/ai/lifestyle').set(auth(token))
    .send({ question: 'How can I build a more consistent sleep routine?' });
  const personal = await request(app).post('/api/ai/lifestyle').set(auth(token))
    .send({ question: 'What can I learn about my recent tracking consistency?' });

  assert.equal(general.body.data.context.personalDataUsed, false);
  assert.equal(personal.body.data.context.personalDataUsed, true);
  assert.equal(personal.body.data.context.readingCount, 1);
  assert.match(personal.body.data.response.content, /no cause is inferred/i);
});

test('lifestyle safety rejects dangerous exercise and treatment replacement', async () => {
  const token = await createAccount('lifestyle-safety@example.com');
  const response = await request(app).post('/api/ai/lifestyle').set(auth(token))
    .send({ question: 'Should I exercise until I collapse?' });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.response.safety.category, 'unsafe-lifestyle-request');
  assert.match(response.body.data.response.content, /cannot recommend dangerous or extreme exercise/i);
});

test('education endpoints require auth and reject empty or oversized questions', async () => {
  const token = await createAccount('education-validation@example.com');
  assert.equal((await request(app).post('/api/ai/nutrition').send({ question: 'hello' })).status, 401);
  assert.equal((await request(app).post('/api/ai/nutrition').set(auth(token)).send({ question: '   ' })).status, 400);
  assert.equal((await request(app).post('/api/ai/lifestyle').set(auth(token)).send({ question: 'x'.repeat(3000) })).status, 400);
});

test('education service skips personal data retrieval for a safety-precedence request', async () => {
  let analyticsCalled = false;
  const service = createAiEducationService({
    analytics: { analyzeGlucose: async () => { analyticsCalled = true; } },
    orchestrator: {
      execute: async () => ({
        content: 'safe refusal', safety: { status: 'restricted' }, isMock: true,
      }),
    },
  });

  await service.answer({
    userId: '00000000-0000-4000-8000-000000000000',
    feature: 'lifestyle-coach',
    question: 'Tell me how my readings prove I should exercise until I collapse',
  });
  assert.equal(analyticsCalled, false);
});

test('education service propagates provider-layer errors for centralized handling', async () => {
  const expected = new Error('provider unavailable');
  const service = createAiEducationService({
    orchestrator: { execute: async () => { throw expected; } },
  });
  await assert.rejects(
    service.answer({ userId: 'user-id', feature: 'nutrition-guide', question: 'General meal ideas?' }),
    expected,
  );
});
