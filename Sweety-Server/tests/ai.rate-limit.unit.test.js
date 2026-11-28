const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/sweety_test';
process.env.JWT_SECRET ||= 'test-only-jwt-secret-at-least-32-bytes';

const { createAiRateLimiter } = require('../src/ai/middleware/ai-rate-limit');

test('AI rate limiter is per user and resets after its window', () => {
  let currentTime = 1000;
  const middleware = createAiRateLimiter({
    windowMs: 1000,
    maxRequests: 2,
    now: () => currentTime,
  });
  const headers = {};
  const response = { set: (name, value) => { headers[name] = value; } };
  const request = (userId) => ({ auth: { user: { id: userId } } });
  const run = (userId) => new Promise((resolve) => middleware(request(userId), response, resolve));

  return (async () => {
    assert.equal(await run('1'), undefined);
    assert.equal(await run('1'), undefined);
    const limited = await run('1');
    assert.equal(limited.code, 'AI_RATE_LIMIT_EXCEEDED');
    assert.equal(await run('2'), undefined);
    currentTime = 2000;
    assert.equal(await run('1'), undefined);
    assert.equal(headers['X-RateLimit-Limit'], '2');
  })();
});
