const { body, param } = require('express-validator');

const updateFineValidationRules = [
  param('type').trim().notEmpty().withMessage('Violation type parameter is required'),
  body('amount')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Amount must be an integer between 1 and 100,000'),
  body('is_active').optional().isBoolean().withMessage('is_active must be a boolean'),
];

module.exports = {
  updateFineValidationRules,
};
