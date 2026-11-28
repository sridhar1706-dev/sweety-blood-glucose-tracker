const { z } = require('zod');

const { isValidIsoDate } = require('../utils/date');

const TIME_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

const createReadingSchema = z
  .object({
    readingDate: z
      .string({ error: 'Reading date is required' })
      .refine(
        isValidIsoDate,
        'Reading date must be a valid date in YYYY-MM-DD format',
      ),
    timeSlot: z.enum(TIME_SLOTS, {
      error: `Time slot must be one of: ${TIME_SLOTS.join(', ')}`,
    }),
    glucoseValue: z
      .number({ error: 'Glucose value must be a number' })
      .int('Glucose value must be a whole number')
      .min(40, 'Glucose value must be at least 40 mg/dL')
      .max(600, 'Glucose value must be at most 600 mg/dL'),
  })
  .strict();

const updateReadingSchema = createReadingSchema;

const listReadingsSchema = z
  .object({
    date: z
      .string()
      .refine(
        isValidIsoDate,
        'Date must be a valid date in YYYY-MM-DD format',
      )
      .optional(),
    page: z.coerce
      .number()
      .int('Page must be a whole number')
      .min(1, 'Page must be at least 1')
      .default(1),
    limit: z.coerce
      .number()
      .int('Limit must be a whole number')
      .min(1, 'Limit must be at least 1')
      .max(100, 'Limit must be at most 100')
      .default(20),
  })
  .strict();

const readingIdSchema = z
  .object({
    id: z.string().regex(/^[1-9]\d*$/, 'Reading ID must be a positive integer'),
  })
  .strict();

module.exports = {
  createReadingSchema,
  listReadingsSchema,
  readingIdSchema,
  TIME_SLOTS,
  updateReadingSchema,
};
