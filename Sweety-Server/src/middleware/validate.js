const AppError = require('../utils/app-error');

const validatedProperties = {
  body: 'validatedBody',
  params: 'validatedParams',
  query: 'validatedQuery',
};

const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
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

  req[validatedProperties[source]] = result.data;
  return next();
};

module.exports = validate;
