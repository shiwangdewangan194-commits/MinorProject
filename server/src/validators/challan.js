const { body, query } = require('express-validator');
const { paginationQueryRules, dateRangeQueryRules } = require('./common');

const listChallansQueryRules = [
  query('q').optional().isString().trim(),
  query('status').optional().isIn(['all', 'paid', 'unpaid', 'overdue']),
  ...dateRangeQueryRules,
  query('vehicleId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('vehicleId must be a positive integer'),
  ...paginationQueryRules,
];

const bulkPayBodyRules = [
  body('ids')
    .isArray({ min: 1, max: 50 })
    .withMessage('ids must be an array of 1 to 50 challan IDs'),
  body('ids.*').isInt({ min: 1 }).withMessage('Each ID in ids must be a positive integer'),
];

module.exports = {
  listChallansQueryRules,
  bulkPayBodyRules,
};
