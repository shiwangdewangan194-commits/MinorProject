const express = require('express');
const { body, query, param } = require('express-validator');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const ChallanService = require('../services/challanService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/challans
 */
router.get(
  '/challans',
  requireDb,
  requireLogin,
  [
    query('q').optional().isString().trim(),
    query('status').optional().isIn(['all', 'paid', 'unpaid', 'overdue']),
    query('from').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('from must be in YYYY-MM-DD format'),
    query('to').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('to must be in YYYY-MM-DD format'),
    query('vehicleId').optional().isInt({ min: 1 }),
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await ChallanService.listChallans({
        q: req.query.q || '',
        status: req.query.status || 'all',
        from: req.query.from || null,
        to: req.query.to || null,
        vehicleId: req.query.vehicleId || null,
        page: req.query.page || 1,
        pageSize: req.query.pageSize || 20,
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/challans/:id (Receipt data)
 */
router.get(
  '/challans/:id',
  requireDb,
  requireLogin,
  [param('id').isInt({ min: 1 }).withMessage('Invalid challan ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const challan = await ChallanService.getChallanById(req.params.id);
      if (!challan) {
        return res.status(404).json({
          error: 'NOT_FOUND',
          message: 'Challan not found',
        });
      }
      return res.json(challan);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/challans/bulk-pay
 * Admin or officer can bulk-pay up to 50 challans
 */
router.post(
  '/challans/bulk-pay',
  requireDb,
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(['ids']),
  [
    body('ids').isArray({ min: 1, max: 50 }).withMessage('ids must be an array of 1 to 50 challan IDs'),
    body('ids.*').isInt({ min: 1 }).withMessage('Each ID in ids must be a positive integer'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await ChallanService.bulkPayChallans(req.body.ids, req.session.user);
      logger.info(
        `Bulk payment processed: ${result.totalSucceeded} succeeded, ${result.totalFailed} failed by ${req.session.user.username}`,
        { requestId: req.id }
      );
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/challans/:id/pay
 */
router.post(
  '/challans/:id/pay',
  requireDb,
  requireLogin,
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid challan ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const paidChallan = await ChallanService.payChallan(req.params.id, req.session.user);
      logger.info(
        `Challan paid ID ${req.params.id} (${paidChallan.challan_no}) - Amount: ₹${paidChallan.total_amount} (Officer: ${req.session.user.username})`,
        { requestId: req.id }
      );
      return res.json(paidChallan);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
