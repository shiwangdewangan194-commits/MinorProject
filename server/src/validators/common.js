const { query } = require('express-validator');
const { normalisePlate } = require('../utils/plate');
const AppError = require('../utils/appError');

function validateVehiclePlate(rawPlate) {
  const norm = normalisePlate(rawPlate);
  if (!norm.valid) {
    throw AppError.badRequest(norm.error, 'INVALID_PLATE', 'plate_no');
  }
  return norm.plate;
}

function validateOwnerPhone(rawPhone) {
  const cleanPhone = String(rawPhone || '')
    .trim()
    .replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    throw AppError.badRequest(
      'Phone number must be exactly 10 digits starting with 6-9',
      'INVALID_PHONE',
      'owner_phone'
    );
  }
  return cleanPhone;
}

function validateOwnerCnic(rawCnic) {
  if (!rawCnic || !String(rawCnic).trim()) {
    return null;
  }
  const cleanCnic = String(rawCnic).trim().replace(/[-\s]/g, '');
  if (!/^[a-zA-Z0-9]{6,20}$/.test(cleanCnic)) {
    throw AppError.badRequest(
      'National ID / CNIC must be 6-20 alphanumeric characters',
      'INVALID_CNIC',
      'owner_cnic'
    );
  }
  return cleanCnic;
}

function validatePasswordStrength(password, field = 'password') {
  if (typeof password !== 'string' || password.length < 8) {
    throw AppError.badRequest(
      'Password must be at least 8 characters long.',
      'PASSWORD_TOO_SHORT',
      field
    );
  }
  if (password.length > 100) {
    throw AppError.badRequest(
      'Password must not exceed 100 characters.',
      'VALIDATION_ERROR',
      field
    );
  }
  return password;
}

function validatePositiveFineAmount(amount, { min = 1, max = 100000, field = 'amount' } = {}) {
  const num = parseInt(amount, 10);
  if (Number.isNaN(num) || num < min || num > max) {
    throw AppError.badRequest(
      `Fine amount must be a positive integer between ₹${min} and ₹${max.toLocaleString('en-IN')}.`,
      'INVALID_FINE_AMOUNT',
      field
    );
  }
  return num;
}

const paginationQueryRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('pageSize must be between 1 and 100'),
];

const dateRangeQueryRules = [
  query('from')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('from must be in YYYY-MM-DD format'),
  query('to')
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('to must be in YYYY-MM-DD format'),
];

module.exports = {
  validateVehiclePlate,
  validateOwnerPhone,
  validateOwnerCnic,
  validatePasswordStrength,
  validatePositiveFineAmount,
  paginationQueryRules,
  dateRangeQueryRules,
};
