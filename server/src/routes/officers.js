const express = require('express');
const { body, param } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const OfficerService = require('../services/officerService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/officers
 * Available to any authenticated user (used for officer directory and cards)
 */
router.get('/officers', requireDb, requireLogin, async (req, res, next) => {
  try {
    const officers = await OfficerService.listOfficers();
    return res.json(officers);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/officers (Admin only)
 */
router.post(
  '/officers',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['username', 'password', 'name', 'role', 'badge_no', 'zone']),
  [
    body('username').trim().notEmpty().withMessage('Username is required').isLength({ min: 3, max: 50 }),
    body('password').notEmpty().withMessage('Password is required').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
    body('name').trim().notEmpty().withMessage('Full name is required').isLength({ max: 100 }),
    body('role').optional().isIn(['admin', 'officer']),
    body('badge_no').optional({ nullable: true }).trim().isLength({ max: 20 }),
    body('zone').optional({ nullable: true }).trim().isLength({ max: 50 }),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const created = await OfficerService.createOfficer(req.body, req.session.user);
      logger.info(`Officer account created: ${created.username} by admin ${req.session.user.username}`, { requestId: req.id });
      return res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/officers/:id/zone (Admin only)
 * Change zone inline
 */
router.put(
  '/officers/:id/zone',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['zone']),
  [
    param('id').isInt({ min: 1 }).withMessage('Invalid officer ID'),
    body('zone').trim().notEmpty().withMessage('Zone cannot be empty').isLength({ max: 50 }),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const updated = await OfficerService.updateOfficerZone(req.params.id, req.body.zone, req.session.user);
      logger.info(`Officer ID ${req.params.id} zone updated to "${req.body.zone}" by admin ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/officers/:id (Admin only)
 */
router.delete(
  '/officers/:id',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid officer ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await OfficerService.deleteOfficer(req.params.id, req.session.user.id, req.session.user);
      logger.info(`Officer account deleted ID ${req.params.id} by admin ${req.session.user.username}`, { requestId: req.id });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
