const express = require('express');

const validate = require('../../middleware/validate');
const chatController = require('./ai-chat.controller');
const {
  conversationParamsSchema,
  createChatConversationSchema,
  paginationSchema,
  renameChatConversationSchema,
  sendChatMessageSchema,
} = require('./ai-chat.validation');

const createAiChatRouter = ({ rateLimit }) => {
  const router = express.Router();

  router.post(
    '/conversations',
    validate(createChatConversationSchema),
    chatController.createConversation,
  );
  router.get(
    '/conversations',
    validate(paginationSchema, 'query'),
    chatController.listConversations,
  );
  router.get(
    '/conversations/:conversationId',
    validate(conversationParamsSchema, 'params'),
    validate(paginationSchema, 'query'),
    chatController.getConversation,
  );
  router.get(
    '/conversations/:conversationId/messages',
    validate(conversationParamsSchema, 'params'),
    validate(paginationSchema, 'query'),
    chatController.listMessages,
  );
  router.post(
    '/conversations/:conversationId/messages',
    rateLimit,
    validate(conversationParamsSchema, 'params'),
    validate(sendChatMessageSchema),
    chatController.sendMessage,
  );
  router.patch(
    '/conversations/:conversationId',
    validate(conversationParamsSchema, 'params'),
    validate(renameChatConversationSchema),
    chatController.renameConversation,
  );
  router.delete(
    '/conversations/:conversationId',
    validate(conversationParamsSchema, 'params'),
    chatController.deleteConversation,
  );

  return router;
};

module.exports = { createAiChatRouter };
