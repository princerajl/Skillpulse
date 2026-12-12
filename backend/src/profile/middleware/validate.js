const AppError = require('../utils/AppError');

// validate(zodSchema) -> checks req.body and replaces it with the cleaned data.
exports.validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.') || 'body',
      message: i.message,
    }));
    return next(new AppError(400, 'Validation failed', details));
  }
  req.body = result.data;
  next();
};

// Makes sure :id in the URL is a positive integer.
exports.validateId = (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return next(new AppError(400, 'Invalid id'));
  }
  req.params.id = id;
  next();
};
