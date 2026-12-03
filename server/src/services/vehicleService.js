const VehicleRepository = require('../repositories/vehicleRepo');
const {
  validateVehiclePlate,
  validateOwnerPhone,
  validateOwnerCnic,
} = require('../validators/common');
const { normalisePlate } = require('../utils/plate');
const { parsePagination } = require('../utils/pagination');
const AppError = require('../utils/appError');
const AuditService = require('./auditService');

class VehicleService {
  /**
   * Search and list vehicles with pagination.
   * Only admins may view archived vehicles.
   */
  static async listVehicles({
    q = '',
    page = 1,
    pageSize = 20,
    includeArchived = false,
    userRole = 'admin',
  } = {}) {
    const canSeeArchived =
      (includeArchived === true || includeArchived === 'true') && userRole === 'admin';

    const { page: pageNum, pageSize: limit, offset } = parsePagination({ page, pageSize });
    const { items, total } = await VehicleRepository.findPaginated({
      q,
      includeArchived: canSeeArchived,
      limit,
      offset,
    });

    return {
      items,
      total,
      page: pageNum,
      pageSize: limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get single vehicle by ID
   */
  static async getVehicleById(id, { required = false } = {}) {
    const vehicle = await VehicleRepository.findById(id);
    if (required && !vehicle) {
      throw AppError.notFound('Vehicle not found', 'NOT_FOUND');
    }
    return vehicle;
  }

  /**
   * Find vehicle by plate number (excludes archived for autocomplete)
   */
  static async getVehicleByPlate(plateNo, includeArchived = false) {
    const norm = normalisePlate(plateNo);
    const targetPlate = norm.valid
      ? norm.plate
      : String(plateNo || '')
          .trim()
          .toUpperCase();
    return VehicleRepository.findByPlate(targetPlate, includeArchived);
  }

  /**
   * Register a new vehicle
   */
  static async createVehicle(
    { plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color },
    actor = null
  ) {
    const validPlate = validateVehiclePlate(plate_no);
    const validPhone = validateOwnerPhone(owner_phone);
    const validCnic = validateOwnerCnic(owner_cnic);

    try {
      const insertId = await VehicleRepository.create({
        plate_no: validPlate,
        owner_name: owner_name.trim(),
        owner_cnic: validCnic,
        owner_phone: validPhone,
        vehicle_type,
        vehicle_model: vehicle_model ? vehicle_model.trim() : null,
        vehicle_color: vehicle_color ? vehicle_color.trim() : null,
      });

      const created = await this.getVehicleById(insertId);

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'CREATE',
          entity: 'vehicle',
          entity_id: created.id,
          details: { plate_no: created.plate_no, vehicle_type: created.vehicle_type },
        });
      }

      return created;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw AppError.conflict('This vehicle is already registered.', 'DUPLICATE_PLATE');
      }
      throw err;
    }
  }

  /**
   * Update vehicle details
   */
  static async updateVehicle(
    id,
    { plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color },
    actor = null
  ) {
    const existing = await this.getVehicleById(id);
    if (!existing) {
      throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
    }

    const validPlate = validateVehiclePlate(plate_no);
    const validPhone = validateOwnerPhone(owner_phone);
    const validCnic = validateOwnerCnic(owner_cnic);

    // Rule: plate may be changed only if the vehicle has no violations
    if (validPlate !== existing.plate_no) {
      const violationCount = await VehicleRepository.countViolations(id);
      if (violationCount > 0) {
        throw AppError.conflict(
          'Plate number cannot be changed because this vehicle already has recorded violations.',
          'PLATE_CHANGE_BLOCKED'
        );
      }
    }

    try {
      await VehicleRepository.updateById(id, {
        plate_no: validPlate,
        owner_name: owner_name.trim(),
        owner_cnic: validCnic,
        owner_phone: validPhone,
        vehicle_type,
        vehicle_model: vehicle_model ? vehicle_model.trim() : null,
        vehicle_color: vehicle_color ? vehicle_color.trim() : null,
      });

      const updated = await this.getVehicleById(id);

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'UPDATE',
          entity: 'vehicle',
          entity_id: id,
          details: { plate_no: updated.plate_no },
        });
      }

      return updated;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        throw AppError.conflict(
          'This vehicle plate is already registered to another vehicle.',
          'DUPLICATE_PLATE'
        );
      }
      throw err;
    }
  }

  /**
   * Get complete history of a vehicle: violations, challans, and summary totals
   */
  static async getVehicleHistory(id) {
    const vehicle = await this.getVehicleById(id);
    if (!vehicle) {
      throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
    }

    const [violations, challans] = await Promise.all([
      VehicleRepository.findHistoryViolations(id),
      VehicleRepository.findHistoryChallans(id),
    ]);

    const totalViolations = violations.length;
    let totalFines = 0;
    let paidAmount = 0;
    let pendingAmount = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    for (const c of challans) {
      const amt = Number(c.total_amount) || 0;
      totalFines += amt;
      if (c.status === 'paid') {
        paidAmount += amt;
        paidCount++;
      } else {
        pendingAmount += amt;
        unpaidCount++;
      }
    }

    return {
      vehicle,
      violations,
      challans,
      totals: {
        totalViolations,
        totalFines,
        paidAmount,
        pendingAmount,
        paidCount,
        unpaidCount,
      },
    };
  }

  /**
   * Soft delete / Archive vehicle
   */
  static async archiveVehicle(id, actor = null) {
    const vehicle = await this.getVehicleById(id);
    if (!vehicle) {
      throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
    }

    await VehicleRepository.setArchived(id, true);
    const archived = await this.getVehicleById(id);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'ARCHIVE',
        entity: 'vehicle',
        entity_id: id,
        details: { plate_no: vehicle.plate_no },
      });
    }

    return archived;
  }

  /**
   * Restore archived vehicle (Admin only)
   */
  static async restoreVehicle(id, actor = null) {
    const vehicle = await this.getVehicleById(id);
    if (!vehicle) {
      throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
    }

    await VehicleRepository.setArchived(id, false);
    const restored = await this.getVehicleById(id);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'RESTORE',
        entity: 'vehicle',
        entity_id: id,
        details: { plate_no: vehicle.plate_no },
      });
    }

    return restored;
  }

  /**
   * Permanent Delete vehicle
   */
  static async deleteVehicle(id, actor = null) {
    const vehicle = await this.getVehicleById(id);
    if (!vehicle) {
      throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
    }

    const unpaidCount = await VehicleRepository.countUnpaidChallans(id);
    if (unpaidCount > 0) {
      throw AppError.conflict(
        `Cannot delete vehicle with active unpaid challans (${unpaidCount} pending). Clear all dues first or archive the vehicle.`,
        'UNPAID_CHALLANS_EXIST'
      );
    }

    const violationCount = await VehicleRepository.countViolations(id);
    if (violationCount > 0) {
      throw AppError.conflict(
        `This vehicle has ${violationCount} recorded violation(s), so it will be archived instead of deleted.`,
        'VEHICLE_HAS_VIOLATIONS',
        { violationCount, shouldArchive: true }
      );
    }

    try {
      await VehicleRepository.deleteById(id);

      if (actor) {
        await AuditService.logAction({
          actor_id: actor.id,
          actor_name: actor.name || actor.username,
          action: 'DELETE',
          entity: 'vehicle',
          entity_id: id,
          details: { plate_no: vehicle.plate_no },
        });
      }

      return {
        success: true,
        message: `Vehicle ${vehicle.plate_no} permanently deleted successfully.`,
      };
    } catch (err) {
      if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        throw AppError.conflict(
          'Cannot delete vehicle because related records exist. Archive the vehicle instead.',
          'VEHICLE_HAS_VIOLATIONS'
        );
      }
      throw err;
    }
  }
}

module.exports = VehicleService;
