const { z } = require('zod');

const env = require('../../config/env');
const { isValidIsoDate } = require('../../utils/date');
const { AI_FEATURES } = require('../features');

const featureSchema = z.enum(AI_FEATURES);
const conversationIdSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, 'Conversation ID must be a positive integer'),
}).strict();

const createConversationSchema = z.object({
  title: z.string({ error: 'Title is required' }).trim().min(1).max(120),
  feature: featureSchema,
}).strict();

const aiRequestSchema = z.object({
  feature: featureSchema,
  input: z
    .string({ error: 'Input is required' })
    .trim()
    .min(1, 'Input cannot be empty')
    .max(env.ai.maxInputLength, `Input must contain at most ${env.ai.maxInputLength} characters`),
  conversationId: z.string().regex(/^[1-9]\d*$/).optional(),
  dateFrom: z.string().refine(isValidIsoDate, 'dateFrom must be YYYY-MM-DD').optional(),
  dateTo: z.string().refine(isValidIsoDate, 'dateTo must be YYYY-MM-DD').optional(),
}).strict().refine(
  ({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo,
  { message: 'dateFrom must not be after dateTo', path: ['dateFrom'] },
);

module.exports = {
  aiRequestSchema,
  conversationIdSchema,
  createConversationSchema,
};
