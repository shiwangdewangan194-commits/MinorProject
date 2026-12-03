const express = require('express');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const {
  validateIdParam,
  ALLOWED_OFFICER_CREATE_FIELDS,
  createOfficerBodyRules,
  updateOfficerZoneBodyRules,
} = require('../validators');
const OfficerService = require('../services/officerService');
const logger = require('../utils/logger');

const router = express.Router();

const officerIdParam = validateIdParam('id', 'officer ID');

/**
 * GET /api/officers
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
  rejectUnknownFields(ALLOWED_OFFICER_CREATE_FIELDS),
  createOfficerBodyRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const created = await OfficerService.createOfficer(req.body, req.session.user);
      logger.info(
        `Officer account created: ${created.username} by admin ${req.session.user.username}`,
        { requestId: req.id }
      );
      return res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/officers/:id/zone (Admin only)
 */
router.put(
  '/officers/:id/zone',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  rejectUnknownFields(['zone']),
  [...officerIdParam, ...updateOfficerZoneBodyRules],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const updated = await OfficerService.updateOfficerZone(
        req.params.id,
        req.body.zone,
        req.session.user
      );
      logger.info(
        `Officer ID ${req.params.id} zone updated to "${req.body.zone}" by admin ${req.session.user.username}`,
        { requestId: req.id }
      );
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
  officerIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await OfficerService.deleteOfficer(
        req.params.id,
        req.session.user.id,
        req.session.user
      );
      logger.info(
        `Officer account deleted ID ${req.params.id} by admin ${req.session.user.username}`,
        { requestId: req.id }
      );
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
