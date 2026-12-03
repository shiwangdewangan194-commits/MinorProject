const { body, query } = require('express-validator');
const { paginationQueryRules, dateRangeQueryRules } = require('./common');

const ALLOWED_VIOLATION_SORT_COLUMNS = [
  'id',
  'created_at',
  'fine_amount',
  'violation_type',
  'location',
  'officer_name',
  'plate_no',
];

const ALLOWED_VIOLATION_FIELDS = [
  'plate_no',
  'vehicle_id',
  'violation_type',
  'location',
  'fine_amount',
  'ai_assisted',
];

const listViolationsQueryRules = [
  ...paginationQueryRules,
  ...dateRangeQueryRules,
  query('type').optional().isString().trim(),
  query('officerId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('officerId must be a positive integer'),
  query('sort')
    .optional()
    .isIn(ALLOWED_VIOLATION_SORT_COLUMNS)
    .withMessage(`Sort column must be one of: ${ALLOWED_VIOLATION_SORT_COLUMNS.join(', ')}`),
  query('dir')
    .optional()
    .isIn(['asc', 'desc', 'ASC', 'DESC'])
    .withMessage('Sort direction must be asc or desc'),
  query('q').optional().isString().trim(),
];

const createViolationBodyRules = [
  body('violation_type').trim().notEmpty().withMessage('Violation type is required'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required')
    .isLength({ max: 150 })
    .withMessage('Location too long'),
  body('plate_no').optional().trim(),
  body('vehicle_id').optional().isInt({ min: 1 }).withMessage('Invalid vehicle ID'),
  body('ai_assisted').optional().isBoolean(),
];

module.exports = {
  ALLOWED_VIOLATION_SORT_COLUMNS,
  ALLOWED_VIOLATION_FIELDS,
  listViolationsQueryRules,
  createViolationBodyRules,
};
