const express = require('express');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const { validateIdParam, listChallansQueryRules, bulkPayBodyRules } = require('../validators');
const ChallanService = require('../services/challanService');
const logger = require('../utils/logger');

const router = express.Router();

const challanIdParam = validateIdParam('id', 'challan ID');

/**
 * GET /api/challans
 */
router.get(
  '/challans',
  requireDb,
  requireLogin,
  listChallansQueryRules,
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
  challanIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const challan = await ChallanService.getChallanById(req.params.id, { required: true });
      return res.json(challan);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/challans/bulk-pay
 */
router.post(
  '/challans/bulk-pay',
  requireDb,
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(['ids']),
  bulkPayBodyRules,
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
  challanIdParam,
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
