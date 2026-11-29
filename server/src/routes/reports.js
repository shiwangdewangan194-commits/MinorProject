const express = require('express');
const { query } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { handleValidationErrors } = require('../middleware/validate');
const StatsService = require('../services/statsService');

const router = express.Router();

/**
 * GET /api/reports/summary (Admin only)
 * Aggregated analytics for revenue, violation distribution, officer performance
 */
router.get(
  '/reports/summary',
  requireDb,
  requireLogin,
  requireRole('admin'),
  [
    query('from').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('from must be in YYYY-MM-DD format'),
    query('to').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('to must be in YYYY-MM-DD format'),
  ],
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
 * Downloadable CSV export with UTF-8 BOM and injection escaping
 */
router.get(
  '/reports/export.csv',
  requireDb,
  requireLogin,
  requireRole('admin'),
  [
    query('type').isIn(['challans', 'violations', 'vehicles']).withMessage('type must be one of: challans, violations, vehicles'),
    query('from').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('from must be in YYYY-MM-DD format'),
    query('to').optional().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('to must be in YYYY-MM-DD format'),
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
