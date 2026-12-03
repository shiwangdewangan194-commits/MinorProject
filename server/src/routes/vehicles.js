const express = require('express');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const {
  validateIdParam,
  ALLOWED_VEHICLE_FIELDS,
  listVehiclesQueryRules,
  vehicleBodyValidationRules,
} = require('../validators');
const VehicleService = require('../services/vehicleService');
const logger = require('../utils/logger');

const router = express.Router();

const vehicleIdParam = validateIdParam('id', 'vehicle ID');

/**
 * GET /api/vehicles
 */
router.get(
  '/vehicles',
  requireDb,
  requireLogin,
  listVehiclesQueryRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await VehicleService.listVehicles({
        q: req.query.q || '',
        page: req.query.page || 1,
        pageSize: req.query.pageSize || 20,
        includeArchived: req.query.includeArchived,
        userRole: req.session.user.role,
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/vehicles/:id/history
 */
router.get(
  '/vehicles/:id/history',
  requireDb,
  requireLogin,
  vehicleIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const history = await VehicleService.getVehicleHistory(req.params.id);
      return res.json(history);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/vehicles/:id
 */
router.get(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  vehicleIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const vehicle = await VehicleService.getVehicleById(req.params.id, { required: true });
      return res.json(vehicle);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles
 */
router.post(
  '/vehicles',
  requireDb,
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(ALLOWED_VEHICLE_FIELDS),
  vehicleBodyValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const created = await VehicleService.createVehicle(req.body, req.session.user);
      logger.info(`Vehicle registered: ${created.plate_no} by ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/vehicles/:id
 */
router.put(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  verifyCsrf,
  vehicleIdParam,
  rejectUnknownFields(ALLOWED_VEHICLE_FIELDS),
  vehicleBodyValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const updated = await VehicleService.updateVehicle(req.params.id, req.body, req.session.user);
      logger.info(
        `Vehicle updated ID ${req.params.id} (${updated.plate_no}) by ${req.session.user.username}`,
        { requestId: req.id }
      );
      return res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles/:id/archive
 */
router.post(
  '/vehicles/:id/archive',
  requireDb,
  requireLogin,
  verifyCsrf,
  vehicleIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const archived = await VehicleService.archiveVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle archived ID ${req.params.id} by ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.json({
        success: true,
        vehicle: archived,
        message: `Vehicle ${archived.plate_no} archived successfully.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles/:id/restore (Admin only)
 */
router.post(
  '/vehicles/:id/restore',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  vehicleIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const restored = await VehicleService.restoreVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle restored ID ${req.params.id} by admin ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.json({
        success: true,
        vehicle: restored,
        message: `Vehicle ${restored.plate_no} restored to active status.`,
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/vehicles/:id
 */
router.delete(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  verifyCsrf,
  vehicleIdParam,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await VehicleService.deleteVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle deleted ID ${req.params.id} by ${req.session.user.username}`, {
        requestId: req.id,
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
