const express = require('express');
const { query } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { handleValidationErrors } = require('../middleware/validate');
const { dateRangeQueryRules } = require('../validators');
const StatsService = require('../services/statsService');

const router = express.Router();

/**
 * GET /api/reports/summary (Admin only)
 */
router.get(
  '/reports/summary',
  requireDb,
  requireLogin,
  requireRole('admin'),
  dateRangeQueryRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const summary = await StatsService.getReportsSummary({
        from: req.query.from || null,
        to: req.query.to || null,
      });
      return res.json(summary);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/reports/export.csv (Admin only)
 */
router.get(
  '/reports/export.csv',
  requireDb,
  requireLogin,
  requireRole('admin'),
  [
    query('type')
      .isIn(['challans', 'violations', 'vehicles'])
      .withMessage('type must be one of: challans, violations, vehicles'),
    ...dateRangeQueryRules,
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const csvString = await StatsService.exportCsv({
        type: req.query.type,
        from: req.query.from || null,
        to: req.query.to || null,
      });

      const filename = `tms_${req.query.type}_export_${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.send(csvString);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
