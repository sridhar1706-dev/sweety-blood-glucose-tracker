const env = require('../../config/env');
const AppError = require('../../utils/app-error');
const { createAiOrchestrator } = require('../services/ai-orchestrator.service');
const conversationService = require('../services/ai-conversation.service');
const safetyService = require('../services/ai-safety.service');
const { createAiChatContextService } = require('./ai-chat-context.service');
const { buildChatPrompt } = require('./ai-chat-prompt');

const createAiChatService = ({
  orchestrator = createAiOrchestrator(),
  conversations = conversationService,
  contextBuilder = createAiChatContextService(),
  promptBuilder = buildChatPrompt,
  safety = safetyService,
} = {}) => {
  const assertHealthChat = async ({ userId, conversationId }) => {
    const conversation = await conversations.assertConversationOwnership({
      userId,
      conversationId,
    });

    if (conversation.feature !== 'health-chat') {
      throw new AppError(
        404,
        'AI_CONVERSATION_NOT_FOUND',
        'Conversation was not found',
      );
    }

    return conversation;
  };

  const sendMessage = async ({ userId, conversationId, message, clientMessageId }) => {
    await assertHealthChat({ userId, conversationId });

    if (clientMessageId) {
      const existing = await conversations.getExchangeByRequestId({
        userId,
        conversationId,
        requestId: clientMessageId,
      });

      if (existing) {
        return {
          conversationId,
          content: existing.assistantMessage.content,
          feature: 'health-chat',
          provider: existing.assistantMessage.provider,
          isMock: existing.assistantMessage.is_mock,
          safety: {
            status: existing.assistantMessage.safety_status,
            category: 'stored-response',
          },
          context: { used: false, replayedRequest: true },
          metadata: {
            requestId: clientMessageId,
            promptVersion: existing.assistantMessage.prompt_version,
            persisted: true,
            replayed: true,
          },
          messages: {
            user: existing.userMessage,
            assistant: existing.assistantMessage,
          },
        };
      }
    }

    const inputSafety = safety.classifyInput(message);
    const [history, chatContext] = inputSafety.precedence
      ? [[], {
          used: false,
          available: true,
          source: 'none',
          reason: 'deterministic-safety-precedence',
        }]
      : await Promise.all([
          conversations.getRecentMessages({
            userId,
            conversationId,
            limit: env.ai.chatMaxHistoryMessages,
          }),
          contextBuilder.build({ userId, input: message }),
        ]);
    const prompt = promptBuilder({ input: message, history, context: chatContext });
    const result = await orchestrator.execute({
      userId,
      feature: 'health-chat',
      input: message,
      conversationId,
      history: prompt.messages,
      instructions: prompt.instructions,
      contextOverride: prompt.context,
      clientMessageId,
      promptVersion: prompt.promptVersion,
    });

    return {
      conversationId,
      ...result,
      context: {
        used: chatContext.used,
        available: chatContext.available,
        source: chatContext.source,
        readingCount: chatContext.readingCount ?? 0,
        dateRange: chatContext.dateRange ?? null,
      },
      metadata: {
        ...result.metadata,
        promptVersion: prompt.promptVersion,
      },
    };
  };

  return {
    createConversation: ({ userId, title }) =>
      conversations.createChatConversation({ userId, title }),
    deleteConversation: async ({ userId, conversationId }) => {
      await assertHealthChat({ userId, conversationId });
      await conversations.deleteConversation({ userId, conversationId });
    },
    getConversation: ({ userId, conversationId, page, limit }) =>
      conversations.getChatConversation({ userId, conversationId, page, limit }),
    listConversations: ({ userId, page, limit }) =>
      conversations.listChatConversations({ userId, page, limit }),
    listMessages: async ({ userId, conversationId, page, limit }) => {
      await assertHealthChat({ userId, conversationId });
      return conversations.listChatMessages({
        userId,
        conversationId,
        page,
        limit,
      });
    },
    renameConversation: async ({ userId, conversationId, title }) => {
      await assertHealthChat({ userId, conversationId });
      return conversations.renameChatConversation({ userId, conversationId, title });
    },
    sendMessage,
  };
};

module.exports = { createAiChatService };
