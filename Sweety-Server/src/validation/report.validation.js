const { z } = require('zod');

const { isValidIsoDate } = require('../utils/date');

const reportDateSchema = z
  .object({
    date: z
      .string({ error: 'Date is required' })
      .refine(
        isValidIsoDate,
        'Date must be a valid date in YYYY-MM-DD format',
      ),
  })
  .strict();

module.exports = { reportDateSchema };
