const express = require('express');
const { query } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { handleValidationErrors } = require('../middleware/validate');
const { paginationQueryRules } = require('../validators');
const AuditService = require('../services/auditService');

const router = express.Router();

/**
 * GET /api/audit (Admin only)
 */
router.get(
  '/audit',
  requireDb,
  requireLogin,
  requireRole('admin'),
  [
    ...paginationQueryRules,
    query('action').optional().isString().trim(),
    query('actor').optional().isString().trim(),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await AuditService.listAuditLogs({
        page: req.query.page || 1,
        pageSize: req.query.pageSize || 20,
        action: req.query.action || '',
        actor: req.query.actor || '',
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
