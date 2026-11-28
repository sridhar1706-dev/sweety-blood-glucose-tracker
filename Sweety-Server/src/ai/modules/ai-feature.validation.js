const { z } = require('zod');

const env = require('../../config/env');
const { isValidIsoDate } = require('../../utils/date');

const today = () => new Date().toISOString().slice(0, 10);
const isoDate = (name) => z.string()
  .refine(isValidIsoDate, `${name} must be a valid YYYY-MM-DD date`)
  .refine((value) => value <= today(), `${name} cannot be in the future`);

const analyzerQuerySchema = z.object({
  period: z.enum(['recent', 'daily', 'weekly', 'monthly', 'range']).default('recent'),
  date: isoDate('date').optional(),
  dateFrom: isoDate('dateFrom').optional(),
  dateTo: isoDate('dateTo').optional(),
}).strict().superRefine(({ period, dateFrom, dateTo }, context) => {
  if (period === 'range' && (!dateFrom || !dateTo)) {
    context.addIssue({ code: 'custom', path: ['dateFrom'], message: 'dateFrom and dateTo are required for a range analysis' });
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    context.addIssue({ code: 'custom', path: ['dateFrom'], message: 'dateFrom must not be after dateTo' });
  }
  if (dateFrom && dateTo) {
    const days = Math.round(
      (new Date(`${dateTo}T00:00:00.000Z`) - new Date(`${dateFrom}T00:00:00.000Z`)) / 86400000,
    ) + 1;
    if (days > env.ai.maxAnalysisRangeDays) {
      context.addIssue({ code: 'custom', path: ['dateFrom'], message: `Date range cannot exceed ${env.ai.maxAnalysisRangeDays} days` });
    }
  }
});

const reportSummaryQuerySchema = z.object({
  type: z.enum(['daily', 'month-to-date', 'monthly']),
  date: isoDate('date'),
}).strict();

const educationQuestionSchema = z.object({
  question: z.string()
    .trim()
    .min(1, 'question is required')
    .max(env.ai.maxInputLength, `question cannot exceed ${env.ai.maxInputLength} characters`),
}).strict();

module.exports = {
  analyzerQuerySchema,
  educationQuestionSchema,
  reportSummaryQuerySchema,
};
