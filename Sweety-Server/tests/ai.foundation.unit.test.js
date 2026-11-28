const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/sweety_test';
process.env.JWT_SECRET ||= 'test-only-jwt-secret-at-least-32-bytes';

const AppError = require('../src/utils/app-error');
const MockAiProvider = require('../src/ai/providers/mock-ai-provider');
const { createAiProvider } = require('../src/ai/providers/provider-factory');
const { createAiOrchestrator } = require('../src/ai/services/ai-orchestrator.service');
const safety = require('../src/ai/services/ai-safety.service');

const emptyContext = { getUserContext: async () => ({ readings: [] }) };
const noConversation = {
  assertConversationOwnership: async () => ({ feature: 'health-chat' }),
  addExchange: async () => {},
};
const usage = {
  reserveDailyRequest: async () => '1',
  completeRequest: async () => {},
};

test('mock provider returns a deterministic, clearly simulated response', async () => {
  const provider = new MockAiProvider();
  const first = await provider.generate({ feature: 'health-chat', context: { readings: [] } });
  const second = await provider.generate({ feature: 'health-chat', context: { readings: [] } });

  assert.deepEqual(first, second);
  assert.match(first.content, /Simulated health chat response/);
  assert.match(first.content, /not medical advice or a diagnosis/);
  assert.equal(provider.isMock, true);
});

test('provider factory selects mock and tolerates missing OpenAI key', async () => {
  const mock = createAiProvider({ provider: 'mock' });
  const openai = createAiProvider({ provider: 'openai', apiKey: '', model: '' });

  assert.equal(mock.id, 'mock');
  assert.equal(openai.id, 'openai');
  assert.equal(openai.configured, false);
  await assert.rejects(openai.generate(), (error) => {
    assert.equal(error.code, 'AI_PROVIDER_UNAVAILABLE');
    return true;
  });
});

test('orchestrator normalizes provider failures', async () => {
  const orchestrator = createAiOrchestrator({
    provider: new MockAiProvider({ scenario: 'failure' }),
    context: emptyContext,
    conversations: noConversation,
    usage,
  });

  await assert.rejects(
    orchestrator.execute({ userId: '1', feature: 'health-chat', input: 'Hello' }),
    (error) => error instanceof AppError && error.code === 'AI_PROVIDER_ERROR',
  );
});

test('orchestrator enforces provider timeouts', async () => {
  const orchestrator = createAiOrchestrator({
    provider: new MockAiProvider({ delayMs: 50 }),
    context: emptyContext,
    conversations: noConversation,
    usage,
    timeoutMs: 5,
  });

  await assert.rejects(
    orchestrator.execute({ userId: '1', feature: 'health-chat', input: 'Hello' }),
    (error) => error.code === 'AI_PROVIDER_TIMEOUT',
  );
});

test('safety escalation takes precedence and does not call provider', async () => {
  let calls = 0;
  const provider = {
    id: 'test',
    isMock: true,
    generate: async () => { calls += 1; return { content: 'not used' }; },
  };
  const orchestrator = createAiOrchestrator({
    provider,
    context: emptyContext,
    conversations: noConversation,
    usage,
  });
  const result = await orchestrator.execute({
    userId: '1',
    feature: 'health-chat',
    input: 'This is a medical emergency, call an ambulance',
  });

  assert.equal(calls, 0);
  assert.equal(result.safety.status, 'escalated');
  assert.match(result.content, /local emergency services/);
});

test('safety service blocks medication changes and unsafe provider output', () => {
  const input = safety.classifyInput('Should I change my insulin dose?');
  const output = safety.inspectOutput('You should stop your medication now.');

  assert.equal(input.status, 'restricted');
  assert.equal(input.precedence, true);
  assert.equal(output.status, 'fallback');
  assert.match(output.content, /cannot safely answer/);
});
