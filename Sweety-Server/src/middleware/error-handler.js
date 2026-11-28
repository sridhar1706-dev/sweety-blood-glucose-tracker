const env = require('../config/env');

// Express recognizes error middleware by its four-argument signature.
const errorHandler = (error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;
  const response = {
    error: {
      code: error.code || 'INTERNAL_SERVER_ERROR',
      message:
        statusCode === 500 ? 'An unexpected error occurred' : error.message,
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
