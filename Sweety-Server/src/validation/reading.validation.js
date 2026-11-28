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

module.exports = { createReadingSchema, TIME_SLOTS };
