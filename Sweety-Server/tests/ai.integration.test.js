const assert = require('node:assert/strict');
const { after, beforeEach, test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4';
process.env.JWT_SECRET = 'test-only-jwt-secret-at-least-32-bytes';
process.env.JWT_EXPIRES_IN = '1h';
process.env.AI_PROVIDER = 'mock';
process.env.AI_RATE_LIMIT_MAX_REQUESTS = '100';
process.env.AI_MAX_DAILY_REQUESTS_PER_USER = '2';

const request = require('supertest');
const app = require('../src/app');
const { pool, closeDatabase } = require('../src/config/database');
const contextService = require('../src/ai/services/ai-context.service');

const createAccount = async (email) => {
  const password = 'TestPassword123!';
  const registration = await request(app).post('/api/auth/register').send({
    name: 'AI Test User',
    email,
    password,
  });
  const login = await request(app).post('/api/auth/login').send({ email, password });

  return {
    user: registration.body.data.user,
    token: login.body.data.token,
  };
};

const authorization = (token) => ({ Authorization: `Bearer ${token}` });

beforeEach(async () => {
  await pool.query('DELETE FROM users');
});

after(async () => {
  await pool.query('DELETE FROM users');
  await closeDatabase();
});

test('AI health is public while user-specific endpoints require authentication', async () => {
  const health = await request(app).get('/api/ai/health');
  const capabilities = await request(app).get('/api/ai/capabilities');
  const respond = await request(app).post('/api/ai/respond').send({
    feature: 'health-chat',
    input: 'Hello',
  });

  assert.equal(health.status, 200);
  assert.deepEqual(health.body.data, {
    service: 'ai',
    status: 'available',
    provider: 'mock',
    simulated: true,
  });
  assert.equal(capabilities.status, 401);
  assert.equal(respond.status, 401);

  const account = await createAccount('capabilities@example.com');
  const authorized = await request(app)
    .get('/api/ai/capabilities')
    .set(authorization(account.token));
  assert.equal(authorized.status, 200);
  assert.equal(authorized.body.data.provider, 'mock');
  assert.equal(authorized.body.data.simulated, true);
  assert.equal(JSON.stringify(authorized.body).includes('API_KEY'), false);
});

test('conversation persistence enforces ownership and cascades message deletion', async () => {
  const userA = await createAccount('ai-owner-a@example.com');
  const userB = await createAccount('ai-owner-b@example.com');
  const created = await request(app)
    .post('/api/ai/conversations')
    .set(authorization(userA.token))
    .send({ title: 'My health questions', feature: 'health-chat' });
  const conversationId = created.body.data.conversation.id;

  assert.equal(created.status, 201);
  const response = await request(app)
    .post('/api/ai/respond')
    .set(authorization(userA.token))
    .send({ feature: 'health-chat', input: 'Summarize the available data', conversationId });
  assert.equal(response.status, 200);
  assert.equal(response.body.data.isMock, true);
  assert.equal(response.body.data.metadata.persisted, true);

  const own = await request(app)
    .get(`/api/ai/conversations/${conversationId}`)
    .set(authorization(userA.token));
  assert.equal(own.status, 200);
  assert.equal(own.body.data.conversation.messages.length, 2);
  assert.deepEqual(own.body.data.conversation.messages.map(({ role }) => role), ['user', 'assistant']);

  const otherRead = await request(app)
    .get(`/api/ai/conversations/${conversationId}`)
    .set(authorization(userB.token));
  const otherDelete = await request(app)
    .delete(`/api/ai/conversations/${conversationId}`)
    .set(authorization(userB.token));
  assert.equal(otherRead.status, 404);
  assert.equal(otherDelete.status, 404);

  const removed = await request(app)
    .delete(`/api/ai/conversations/${conversationId}`)
    .set(authorization(userA.token));
  assert.equal(removed.status, 204);
  const messageCount = await pool.query(
    'SELECT count(*) FROM ai_messages WHERE conversation_id = $1',
    [conversationId],
  );
  assert.equal(messageCount.rows[0].count, '0');
});

test('AI context retrieves only readings owned by the authenticated user identity', async () => {
  const userA = await createAccount('context-a@example.com');
  const userB = await createAccount('context-b@example.com');
  const readingDate = '2025-01-15';

  await request(app).post('/api/readings').set(authorization(userA.token)).send({
    readingDate,
    timeSlot: 'Morning (fasting)',
    glucoseValue: 91,
  });
  await request(app).post('/api/readings').set(authorization(userB.token)).send({
    readingDate,
    timeSlot: 'Morning (fasting)',
    glucoseValue: 222,
  });

  const context = await contextService.getUserContext({
    userId: userA.user.id,
    dateFrom: readingDate,
    dateTo: readingDate,
  });
  assert.equal(context.readings.length, 1);
  assert.equal(context.readings[0].glucose_value, 91);
  assert.equal(context.readings.some(({ glucose_value }) => glucose_value === 222), false);
});

test('AI request validation rejects oversized input and invalid identifiers', async () => {
  const account = await createAccount('validation-ai@example.com');
  const oversized = await request(app)
    .post('/api/ai/respond')
    .set(authorization(account.token))
    .send({ feature: 'health-chat', input: 'x'.repeat(2001) });
  const invalidId = await request(app)
    .get('/api/ai/conversations/not-a-number')
    .set(authorization(account.token));

  assert.equal(oversized.status, 400);
  assert.equal(oversized.body.error.code, 'VALIDATION_ERROR');
  assert.equal(invalidId.status, 400);
});

test('daily AI usage limit blocks requests without affecting other APIs', async () => {
  const account = await createAccount('daily-limit@example.com');
  const send = () => request(app)
    .post('/api/ai/respond')
    .set(authorization(account.token))
    .send({ feature: 'health-chat', input: 'Provide a simulated response' });

  assert.equal((await send()).status, 200);
  assert.equal((await send()).status, 200);
  const limited = await send();
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'AI_DAILY_LIMIT_EXCEEDED');

  const profile = await request(app)
    .get('/api/auth/me')
    .set(authorization(account.token));
  assert.equal(profile.status, 200);
});

test('safety response takes precedence and is persisted with escalation metadata', async () => {
  const account = await createAccount('safety-ai@example.com');
  const conversation = await request(app)
    .post('/api/ai/conversations')
    .set(authorization(account.token))
    .send({ title: 'Safety request', feature: 'health-chat' });
  const response = await request(app)
    .post('/api/ai/respond')
    .set(authorization(account.token))
    .send({
      feature: 'health-chat',
      input: 'This is a medical emergency, call an ambulance',
      conversationId: conversation.body.data.conversation.id,
    });

  assert.equal(response.status, 200);
  assert.equal(response.body.data.safety.status, 'escalated');
  assert.match(response.body.data.content, /local emergency services/);
  const stored = await pool.query(
    `SELECT safety_status FROM ai_messages
     WHERE conversation_id = $1 ORDER BY id`,
    [conversation.body.data.conversation.id],
  );
  assert.deepEqual(stored.rows.map(({ safety_status }) => safety_status), ['escalated', 'escalated']);
});
