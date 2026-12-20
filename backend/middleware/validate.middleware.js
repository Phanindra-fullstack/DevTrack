const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validateMiddleware(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new ApiError(400, 'Validation failed', errors));
  }
  return next();
}

module.exports = validateMiddleware;
