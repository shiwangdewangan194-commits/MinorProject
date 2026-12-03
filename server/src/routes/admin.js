const express = require('express');
const { body } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const OfficerService = require('../services/officerService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * POST /api/admin/reset
 * Resets demo data. Admin only, requires explicit typed confirmation "RESET".
 */
router.post(
  '/admin/reset',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['confirmation']),
  [
    body('confirmation')
      .equals('RESET')
      .withMessage('You must type "RESET" to confirm data reset.'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await OfficerService.resetDemoData(req.body.confirmation, req.session.user);
      logger.warn(`SYSTEM RESET performed by admin ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
