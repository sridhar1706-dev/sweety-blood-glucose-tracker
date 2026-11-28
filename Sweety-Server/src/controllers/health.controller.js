const healthService = require('../services/health.service');
const AppError = require('../utils/app-error');

const get = async (_req, res, next) => {
  try {
    const health = await healthService.getHealth();
    res.status(200).json({ data: health });
  } catch (_error) {
    next(
      new AppError(
        503,
        'SERVICE_UNAVAILABLE',
        'The API cannot connect to its database',
      ),
    );
  }
};

module.exports = { get };
