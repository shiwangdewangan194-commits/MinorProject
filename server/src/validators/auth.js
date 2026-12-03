const { body } = require('express-validator');

const loginValidationRules = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('Username is required')
    .isLength({ max: 50 })
    .withMessage('Username too long'),
  body('password')
    .isString()
    .withMessage('Password is required')
    .bail()
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ max: 100 })
    .withMessage('Password too long'),
  body('role').isIn(['admin', 'officer']).withMessage('Role must be either admin or officer'),
];

const changePasswordValidationRules = [
  body('currentPassword')
    .isString()
    .withMessage('Current password is required')
    .bail()
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .withMessage('New password must be at least 8 characters long')
    .bail()
    .isLength({ min: 8, max: 100 })
    .withMessage('New password must be at least 8 characters long'),
];

module.exports = {
  loginValidationRules,
  changePasswordValidationRules,
};
