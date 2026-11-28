const AppError = require('../utils/app-error');

const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));

    return next(
      new AppError(
        400,
        'VALIDATION_ERROR',
        'Request validation failed',
        details,
      ),
    );
  }

  req.validatedBody = result.data;
  return next();
};

module.exports = validate;
