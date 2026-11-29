const express = require('express');
const { body, param } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const FinesService = require('../services/finesService');

const router = express.Router();

/**
 * GET /api/fines
 * Any authenticated officer or admin can view the current fines schedule
 */
router.get('/fines', requireDb, requireLogin, async (req, res, next) => {
  try {
    const fines = await FinesService.listFines();
    return res.json(fines);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/fines/:type
 * Admin only: update fine amount or active status
 */
router.put(
  '/fines/:type',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['amount', 'is_active']),
  [
    param('type').trim().notEmpty().withMessage('Violation type parameter is required'),
    body('amount').isInt({ min: 1, max: 100000 }).withMessage('Amount must be an integer between 1 and 100,000'),
    body('is_active').optional().isBoolean().withMessage('is_active must be a boolean'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const updated = await FinesService.updateFine(
        req.params.type,
        {
          amount: req.body.amount,
          is_active: req.body.is_active !== undefined ? req.body.is_active : true,
        },
        req.session.user
      );
      return res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
