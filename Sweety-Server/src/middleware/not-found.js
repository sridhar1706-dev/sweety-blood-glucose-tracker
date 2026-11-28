const AppError = require('../utils/app-error');

const notFound = (req, _res, next) => {
  next(
    new AppError(
      404,
      'ROUTE_NOT_FOUND',
      `Route ${req.method} ${req.originalUrl} was not found`,
    ),
  );
};

module.exports = notFound;
