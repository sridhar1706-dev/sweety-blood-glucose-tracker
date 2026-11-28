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
});

module.exports = env;
