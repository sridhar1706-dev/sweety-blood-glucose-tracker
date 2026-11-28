const env = require('../config/env');

// Express recognizes error middleware by its four-argument signature.
const errorHandler = (error, _req, res, _next) => {
  const invalidJson = error.type === 'entity.parse.failed';
  const payloadTooLarge = error.type === 'entity.too.large';
  const statusCode =
    error.statusCode ||
    (invalidJson ? 400 : undefined) ||
    (payloadTooLarge ? 413 : undefined) ||
    500;
  const response = {
    error: {
      code: invalidJson
        ? 'INVALID_JSON'
        : payloadTooLarge
          ? 'PAYLOAD_TOO_LARGE'
          : error.code || 'INTERNAL_SERVER_ERROR',
      message:
        statusCode === 500
          ? 'An unexpected error occurred'
          : invalidJson
            ? 'Request body contains invalid JSON'
            : payloadTooLarge
              ? 'Request body exceeds the allowed size'
              : error.message,
    },
  };

  if (error.details) {
    response.error.details = error.details;
  }

  if (statusCode === 500 && env.nodeEnv !== 'test') {
    console.error(error);
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
