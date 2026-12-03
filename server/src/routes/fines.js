const express = require('express');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const { updateFineValidationRules } = require('../validators');
const FinesService = require('../services/finesService');

const router = express.Router();

/**
 * GET /api/fines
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
 * PUT /api/fines/:type (Admin only)
 */
router.put(
  '/fines/:type',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['amount', 'is_active']),
  updateFineValidationRules,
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
