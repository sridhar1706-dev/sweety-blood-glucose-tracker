const path = require('node:path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
  quiet: true,
});

const parsePort = (value) => {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return port;
};

const parseCorsOrigins = (value) =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const parseBoolean = (name, value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;

  throw new Error(`${name} must be either true or false`);
};

const parseInteger = (name, value, minimum, maximum) => {
  const number = Number(value);

  if (!Number.isInteger(number) || number < minimum || number > maximum) {
    throw new Error(`${name} must be an integer between ${minimum} and ${maximum}`);
  }

  return number;
};

const requireEnvironmentVariable = (name) => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
};

const parseJwtExpiration = (value) => {
  if (!/^\d+[smhd]$/.test(value)) {
    throw new Error(
      'JWT_EXPIRES_IN must be a number followed by s, m, h, or d',
    );
  }

  return value;
};

const parseAiProvider = (value) => {
  if (!['mock', 'openai'].includes(value)) {
    throw new Error('AI_PROVIDER must be either mock or openai');
  }

  return value;
};

const jwtSecret = requireEnvironmentVariable('JWT_SECRET');

if (Buffer.byteLength(jwtSecret, 'utf8') < 32) {
  throw new Error('JWT_SECRET must contain at least 32 bytes');
}

const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parsePort(process.env.PORT || '3000'),
  corsOrigins: parseCorsOrigins(
    process.env.CORS_ORIGIN || 'http://localhost:5173',
  ),
  databaseUrl: requireEnvironmentVariable('DATABASE_URL'),
  databaseSsl: parseBoolean('DB_SSL', process.env.DB_SSL || 'false'),
  bcryptRounds: parseInteger(
    'BCRYPT_ROUNDS',
    process.env.BCRYPT_ROUNDS || '12',
    4,
    15,
  ),
  jwtSecret,
  jwtExpiresIn: parseJwtExpiration(process.env.JWT_EXPIRES_IN || '1h'),
  ai: Object.freeze({
    enabled: parseBoolean('AI_ENABLED', process.env.AI_ENABLED || 'true'),
    provider: parseAiProvider(process.env.AI_PROVIDER || 'mock'),
    model: process.env.AI_MODEL?.trim() || '',
    apiKey: process.env.AI_API_KEY?.trim() || '',
    requestTimeoutMs: parseInteger(
      'AI_REQUEST_TIMEOUT_MS',
      process.env.AI_REQUEST_TIMEOUT_MS || '5000',
      100,
      120000,
    ),
    maxInputLength: parseInteger(
      'AI_MAX_INPUT_LENGTH',
      process.env.AI_MAX_INPUT_LENGTH || '2000',
      100,
      20000,
    ),
    rateLimitWindowMs: parseInteger(
      'AI_RATE_LIMIT_WINDOW_MS',
      process.env.AI_RATE_LIMIT_WINDOW_MS || '60000',
      1000,
      3600000,
    ),
    rateLimitMaxRequests: parseInteger(
      'AI_RATE_LIMIT_MAX_REQUESTS',
      process.env.AI_RATE_LIMIT_MAX_REQUESTS || '10',
      1,
      1000,
    ),
    maxContextRecords: parseInteger(
      'AI_MAX_CONTEXT_RECORDS',
      process.env.AI_MAX_CONTEXT_RECORDS || '20',
      1,
      100,
    ),
    maxDailyRequestsPerUser: parseInteger(
      'AI_MAX_DAILY_REQUESTS_PER_USER',
      process.env.AI_MAX_DAILY_REQUESTS_PER_USER || '100',
      1,
      10000,
    ),
    chatMaxHistoryMessages: parseInteger(
      'AI_CHAT_MAX_HISTORY_MESSAGES',
      process.env.AI_CHAT_MAX_HISTORY_MESSAGES || '12',
      2,
      50,
    ),
    chatMaxPromptLength: parseInteger(
      'AI_CHAT_MAX_PROMPT_LENGTH',
      process.env.AI_CHAT_MAX_PROMPT_LENGTH || '12000',
      1000,
      50000,
    ),
    chatContextDays: parseInteger(
      'AI_CHAT_CONTEXT_DAYS',
      process.env.AI_CHAT_CONTEXT_DAYS || '30',
      1,
      365,
    ),
    maxAnalysisRangeDays: parseInteger(
      'AI_MAX_ANALYSIS_RANGE_DAYS',
      process.env.AI_MAX_ANALYSIS_RANGE_DAYS || '366',
      1,
      1095,
    ),
  }),
});

module.exports = env;
