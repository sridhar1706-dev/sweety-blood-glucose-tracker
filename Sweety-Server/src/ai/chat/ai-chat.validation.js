const { z } = require('zod');

const env = require('../../config/env');

const conversationParamsSchema = z.object({
  conversationId: z
    .string()
    .regex(/^[1-9]\d*$/, 'Conversation ID must be a positive integer'),
}).strict();

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

const createChatConversationSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
}).strict();

const renameChatConversationSchema = z.object({
  title: z.string({ error: 'Title is required' }).trim().min(1).max(120),
}).strict();

const sendChatMessageSchema = z.object({
  message: z
    .string({ error: 'Message is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(
      env.ai.maxInputLength,
      `Message must contain at most ${env.ai.maxInputLength} characters`,
    ),
  clientMessageId: z.string().uuid('clientMessageId must be a UUID').optional(),
}).strict();

module.exports = {
  conversationParamsSchema,
  createChatConversationSchema,
  paginationSchema,
  renameChatConversationSchema,
  sendChatMessageSchema,
};
