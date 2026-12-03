const { validationResult } = require('express-validator');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstError = errors.array()[0];
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: firstError.msg,
      field: firstError.path || firstError.param,
      details: errors.array().map((e) => ({
        field: e.path || e.param,
        message: e.msg,
      })),
    });
  }
  next();
}

/**
 * Middleware to reject unexpected/unknown body fields
 */
function rejectUnknownFields(allowedFields) {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== 'object') {
      return next();
    }
    const incomingFields = Object.keys(req.body);
    const extra = incomingFields.filter((f) => !allowedFields.includes(f));
    if (extra.length > 0) {
      return res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: `Unexpected field(s): ${extra.join(', ')}`,
      });
    }
    next();
  };
}

module.exports = {
  handleValidationErrors,
  rejectUnknownFields,
};
