const { z } = require('zod');

const registerSchema = z
  .object({
    name: z
      .string({ error: 'Name is required' })
      .trim()
      .min(2, 'Name must contain at least 2 characters')
      .max(100, 'Name must contain at most 100 characters'),
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Email must be a valid email address')
      .max(255, 'Email must contain at most 255 characters'),
    password: z
      .string({ error: 'Password is required' })
      .min(8, 'Password must contain at least 8 characters')
      .refine(
        (password) => Buffer.byteLength(password, 'utf8') <= 72,
        'Password must contain at most 72 bytes',
      ),
  })
  .strict();

const loginSchema = z
  .object({
    email: z
      .string({ error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Email must be a valid email address')
      .max(255, 'Email must contain at most 255 characters'),
    password: z
      .string({ error: 'Password is required' })
      .min(1, 'Password is required')
      .refine(
        (password) => Buffer.byteLength(password, 'utf8') <= 72,
        'Password must contain at most 72 bytes',
      ),
  })
  .strict();

module.exports = { registerSchema, loginSchema };
