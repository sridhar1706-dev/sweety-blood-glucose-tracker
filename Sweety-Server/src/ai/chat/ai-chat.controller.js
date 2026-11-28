const { createAiChatService } = require('./ai-chat.service');

const chatService = createAiChatService();

const createConversation = async (req, res, next) => {
  try {
    const conversation = await chatService.createConversation({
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
    const result = await chatService.listConversations({
      userId: req.auth.user.id,
      ...req.validatedQuery,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const getConversation = async (req, res, next) => {
  try {
    const conversation = await chatService.getConversation({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.conversationId,
      ...req.validatedQuery,
    });
    res.status(200).json({ data: { conversation } });
  } catch (error) {
    next(error);
  }
};

const listMessages = async (req, res, next) => {
  try {
    const result = await chatService.listMessages({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.conversationId,
      ...req.validatedQuery,
    });
    res.status(200).json({ data: result });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const exchange = await chatService.sendMessage({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.conversationId,
      ...req.validatedBody,
    });
    res.status(200).json({ data: { exchange } });
  } catch (error) {
    next(error);
  }
};

const renameConversation = async (req, res, next) => {
  try {
    const conversation = await chatService.renameConversation({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.conversationId,
      title: req.validatedBody.title,
    });
    res.status(200).json({ data: { conversation } });
  } catch (error) {
    next(error);
  }
};

const deleteConversation = async (req, res, next) => {
  try {
    await chatService.deleteConversation({
      userId: req.auth.user.id,
      conversationId: req.validatedParams.conversationId,
    });
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createConversation,
  deleteConversation,
  getConversation,
  listConversations,
  listMessages,
  renameConversation,
  sendMessage,
};
