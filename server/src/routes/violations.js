const express = require('express');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const {
  ALLOWED_VIOLATION_FIELDS,
  listViolationsQueryRules,
  createViolationBodyRules,
} = require('../validators');
const ViolationService = require('../services/violationService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/violations
 */
router.get(
  '/violations',
  requireDb,
  requireLogin,
  listViolationsQueryRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await ViolationService.listViolations({
        page: req.query.page || 1,
        pageSize: req.query.pageSize || 20,
        type: req.query.type || '',
        officerId: req.query.officerId || null,
        from: req.query.from || null,
        to: req.query.to || null,
        sort: req.query.sort || 'created_at',
        dir: req.query.dir || 'desc',
        q: req.query.q || '',
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/violations
 */
router.post(
  '/violations',
  requireDb,
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(ALLOWED_VIOLATION_FIELDS),
  createViolationBodyRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await ViolationService.recordViolation(
        {
          plate_no: req.body.plate_no,
          vehicle_id: req.body.vehicle_id,
          violation_type: req.body.violation_type,
          location: req.body.location,
          ai_assisted: req.body.ai_assisted,
          officer_id: req.session.user.id,
          officer_name: req.session.user.name,
        },
        req.session.user
      );

      logger.info(
        `Violation recorded: ${result.violation.violation_type} on ${result.violation.plate_no} - Challan ${result.challan.challan_no} (Officer: ${req.session.user.username})`,
        { requestId: req.id }
      );

      return res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
