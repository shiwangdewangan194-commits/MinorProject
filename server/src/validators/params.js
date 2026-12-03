const { param } = require('express-validator');

/**
 * Reusable positive integer route parameter validator (:id by default).
 */
function validateIdParam(paramName = 'id', label = 'record ID') {
  return [param(paramName).isInt({ min: 1 }).withMessage(`Invalid ${label}`)];
}

module.exports = {
  validateIdParam,
};
