const express = require('express');
const { body, query } = require('express-validator');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const ViolationService = require('../services/violationService');
const logger = require('../utils/logger');

const router = express.Router();

const allowedSortColumns = ['id', 'created_at', 'fine_amount', 'violation_type', 'location', 'officer_name', 'plate_no'];

/**
 * GET /api/violations
 */
router.get(
  '/violations',
  requireDb,
  requireLogin,
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isString().trim(),
    query('officerId').optional().isInt({ min: 1 }),
    query('from').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('from must be in YYYY-MM-DD format'),
    query('to').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('to must be in YYYY-MM-DD format'),
    query('sort').optional().isIn(allowedSortColumns).withMessage(`Sort column must be one of: ${allowedSortColumns.join(', ')}`),
    query('dir').optional().isIn(['asc', 'desc', 'ASC', 'DESC']).withMessage('Sort direction must be asc or desc'),
    query('q').optional().isString().trim(),
  ],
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
  rejectUnknownFields(['plate_no', 'vehicle_id', 'violation_type', 'location', 'fine_amount']),
  [
    body('violation_type').trim().notEmpty().withMessage('Violation type is required'),
    body('location').trim().notEmpty().withMessage('Location is required').isLength({ max: 150 }).withMessage('Location too long'),
    body('plate_no').optional().trim(),
    body('vehicle_id').optional().isInt({ min: 1 }),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { plate_no, vehicle_id, violation_type, location } = req.body;

      if (!plate_no && !vehicle_id) {
        return res.status(400).json({
          error: 'VALIDATION_ERROR',
          message: 'Either vehicle plate number or vehicle ID must be provided.',
        });
      }

      const result = await ViolationService.recordViolation(
        {
          plate_no,
          vehicle_id,
          violation_type,
          location,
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
