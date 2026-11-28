const { randomUUID } = require('node:crypto');

const env = require('../../config/env');
const AppError = require('../../utils/app-error');
const aiLogger = require('../ai-logger');
const { AI_FEATURES } = require('../features');
const { createAiProvider } = require('../providers/provider-factory');
const contextService = require('./ai-context.service');
const conversationService = require('./ai-conversation.service');
const safetyService = require('./ai-safety.service');
const usageService = require('./ai-usage.service');

const createAiOrchestrator = ({
  provider = createAiProvider(),
  context = contextService,
  conversations = conversationService,
  safety = safetyService,
  usage = usageService,
  timeoutMs = env.ai.requestTimeoutMs,
} = {}) => {
  const callProvider = async (request) => {
    const controller = new AbortController();
    let timer;

    try {
      return await Promise.race([
        provider.generate({ ...request, signal: controller.signal }),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(
              new AppError(
                504,
                'AI_PROVIDER_TIMEOUT',
                'The AI provider did not respond in time',
              ),
            );
          }, timeoutMs);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };

  const execute = async ({
    userId,
    feature,
    input,
    conversationId,
    dateFrom,
    dateTo,
    history = [],
    instructions,
    contextOverride,
    clientMessageId,
    promptVersion,
  }) => {
    if (
      typeof input !== 'string' ||
      input.trim().length === 0 ||
      input.length > env.ai.maxInputLength ||
      !AI_FEATURES.includes(feature)
    ) {
      throw new AppError(400, 'INVALID_AI_REQUEST', 'AI request is invalid');
    }

    if (!env.ai.enabled) {
      throw new AppError(503, 'AI_DISABLED', 'AI features are currently disabled');
    }

    if (conversationId) {
      const conversation = await conversations.assertConversationOwnership({
        userId,
        conversationId,
      });

      if (conversation.feature !== feature) {
        throw new AppError(
          409,
          'AI_CONVERSATION_FEATURE_MISMATCH',
          'The request feature does not match the conversation feature',
        );
      }
    }

    const requestId = randomUUID();
    const startedAt = Date.now();
    const usageId = await usage.reserveDailyRequest({
      userId,
      feature,
      provider: provider.id,
    });
    const inputSafety = safety.classifyInput(input);

    try {
      let content;
      let safetyStatus = inputSafety.status;
      let safetyCategory = inputSafety.category;
      let model = null;
      let contextRecordCount = 0;
      let persistedExchange = null;

      if (inputSafety.precedence) {
        content = inputSafety.response;
      } else {
        const authorizedContext = contextOverride === undefined
          ? await context.getUserContext({ userId, dateFrom, dateTo })
          : contextOverride;
        contextRecordCount = authorizedContext.readingCount
          ?? authorizedContext.readings?.length
          ?? 0;
        const providerResponse = await callProvider({
          feature,
          input,
          context: authorizedContext,
          history,
          messages: history,
          instructions,
        });
        const outputSafety = safety.inspectOutput(providerResponse.content);

        content = outputSafety.content;
        safetyStatus = outputSafety.status;
        safetyCategory = outputSafety.category;
        model = providerResponse.model || null;
      }

      if (conversationId) {
        persistedExchange = await conversations.addExchange({
          userId,
          conversationId,
          userContent: input,
          assistantContent: content,
          provider: provider.id,
          isMock: provider.isMock,
          safetyStatus,
          requestId: clientMessageId,
          promptVersion,
        });

        if (persistedExchange.replayed) {
          content = persistedExchange.assistantMessage.content;
          safetyStatus = persistedExchange.assistantMessage.safety_status;
          safetyCategory = 'stored-response';
        }
      }

      const outcome = inputSafety.precedence ? 'blocked' : 'completed';
      await usage.completeRequest({ usageId, outcome });
      aiLogger.info({
        event: 'request-complete',
        requestId,
        feature,
        provider: provider.id,
        safetyStatus,
        outcome,
        durationMs: Date.now() - startedAt,
      });

      return {
        content,
        feature,
        provider: provider.id,
        isMock: provider.isMock,
        safety: { status: safetyStatus, category: safetyCategory },
        metadata: {
          requestId,
          model,
          contextRecordCount,
          persisted: Boolean(conversationId),
          replayed: Boolean(persistedExchange?.replayed),
        },
        messages: persistedExchange
          ? {
              user: persistedExchange.userMessage,
              assistant: persistedExchange.assistantMessage,
            }
          : null,
      };
    } catch (error) {
      const timedOut = error.code === 'AI_PROVIDER_TIMEOUT';
      await usage.completeRequest({
        usageId,
        outcome: timedOut ? 'timed_out' : 'failed',
      });
      aiLogger.error({
        event: 'request-failed',
        requestId,
        feature,
        provider: provider.id,
        outcome: timedOut ? 'timed_out' : 'failed',
        durationMs: Date.now() - startedAt,
      });

      if (error instanceof AppError) throw error;
      throw new AppError(
        502,
        'AI_PROVIDER_ERROR',
        'The AI service could not complete the request',
      );
    }
  };

  return { execute, provider };
};

module.exports = { createAiOrchestrator };
