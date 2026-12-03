const { body } = require('express-validator');

const ALLOWED_OFFICER_CREATE_FIELDS = ['username', 'password', 'name', 'role', 'badge_no', 'zone'];

const createOfficerBodyRules = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 8, max: 100 })
    .withMessage('Password must be at least 8 characters'),
  body('name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 100 }),
  body('role').optional().isIn(['admin', 'officer']).withMessage('Role must be admin or officer'),
  body('badge_no').optional({ nullable: true }).trim().isLength({ max: 20 }),
  body('zone').optional({ nullable: true }).trim().isLength({ max: 50 }),
];

const updateOfficerZoneBodyRules = [
  body('zone')
    .trim()
    .notEmpty()
    .withMessage('Zone cannot be empty')
    .isLength({ max: 50 })
    .withMessage('Zone must not exceed 50 characters'),
];

module.exports = {
  ALLOWED_OFFICER_CREATE_FIELDS,
  createOfficerBodyRules,
  updateOfficerZoneBodyRules,
};
