const env = require('../../config/env');
const { AI_FEATURES } = require('../features');
const { createAiOrchestrator } = require('../services/ai-orchestrator.service');
const conversationService = require('../services/ai-conversation.service');
const safetyService = require('../services/ai-safety.service');

const orchestrator = createAiOrchestrator();

const health = (_req, res) => {
  const mock = orchestrator.provider.isMock;
  const available = env.ai.enabled && (mock || orchestrator.provider.configured);

  res.status(200).json({
    data: {
      service: 'ai',
      status: !env.ai.enabled ? 'disabled' : available ? 'available' : 'unavailable',
      provider: orchestrator.provider.id,
      simulated: mock,
    },
  });
};

const capabilities = (_req, res) => {
  res.status(200).json({
    data: {
      enabled: env.ai.enabled,
      provider: orchestrator.provider.id,
      simulated: orchestrator.provider.isMock,
      features: AI_FEATURES.map((id) => ({
        id,
        status: [
          'health-chat',
          'glucose-analyzer',
          'report-summary',
          'nutrition-guide',
          'lifestyle-coach',
        ].includes(id)
          ? 'backend-available'
          : 'foundation-only',
      })),
      limits: {
        maxInputLength: env.ai.maxInputLength,
        maxContextRecords: env.ai.maxContextRecords,
        maxDailyRequests: env.ai.maxDailyRequestsPerUser,
      },
      safety: safetyService.getSafetyCapabilities(),
    },
  });
};

const respond = async (req, res, next) => {
  try {
    const result = await orchestrator.execute({
      userId: req.auth.user.id,
      ...req.validatedBody,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const createConversation = async (req, res, next) => {
  try {
    const conversation = await conversationService.createConversation({
      userId: req.auth.user.id,
      ...req.validatedBody,
    });
    res.status(201).json({ data: { conversation } });
  } catch (error) {
    next(error);
  }
};

const listConversations = async (req, res, next) => {
  try {
    const conversations = await conversationService.listConversations({
      userId: req.auth.user.id,
    });
    res.status(200).json({ data: { conversations } });
  } catch (error) {
    next(error);
  }
};

const getConversation = async (req, res, next) => {
  try {
    const conversation = await conversationService.getConversation({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.id,
    });
    res.status(200).json({ data: { conversation } });
  } catch (error) {
    next(error);
  }
};

const deleteConversation = async (req, res, next) => {
  try {
    await conversationService.deleteConversation({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.id,
    });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  capabilities,
  createConversation,
  deleteConversation,
  getConversation,
  health,
  listConversations,
  respond,
};
