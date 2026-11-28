const express = require('express');

const authenticate = require('../../middleware/authenticate');
const validate = require('../../middleware/validate');
const aiController = require('../controllers/ai.controller');
const { createAiRateLimiter } = require('../middleware/ai-rate-limit');
const { createAiChatRouter } = require('../chat/ai-chat.routes');
const { createAiFeatureRouter } = require('../modules/ai-feature.routes');
const {
  aiRequestSchema,
  conversationIdSchema,
  createConversationSchema,
} = require('../validation/ai.validation');

const router = express.Router();
const aiRateLimit = createAiRateLimiter();

router.get('/health', aiController.health);
router.use(authenticate);
router.get('/capabilities', aiController.capabilities);
router.use('/chat', createAiChatRouter({ rateLimit: aiRateLimit }));
router.use('/', createAiFeatureRouter({ rateLimit: aiRateLimit }));
router.post(
  '/respond',
  aiRateLimit,
  validate(aiRequestSchema),
  aiController.respond,
);
router.post(
  '/conversations',
  validate(createConversationSchema),
  aiController.createConversation,
);
router.get('/conversations', aiController.listConversations);
router.get(
  '/conversations/:id',
  validate(conversationIdSchema, 'params'),
  aiController.getConversation,
);
router.delete(
  '/conversations/:id',
  validate(conversationIdSchema, 'params'),
  aiController.deleteConversation,
);

module.exports = router;
