const db = require('../config/db');
const { getFineForViolation } = require('../config/fines');
const { normalisePlate } = require('../utils/plate');
const { generateChallanNo } = require('../utils/challanNo');
const { parsePagination } = require('../utils/pagination');
const AppError = require('../utils/appError');
const { ALLOWED_VIOLATION_SORT_COLUMNS } = require('../validators/violation');
const ViolationRepository = require('../repositories/violationRepo');
const ChallanRepository = require('../repositories/challanRepo');
const VehicleService = require('./vehicleService');
const AuditService = require('./auditService');
const { invalidateAiCaches } = require('./aiService');

class ViolationService {
  /**
   * List recorded violations with pagination, filtering, and sorting
   */
  static async listViolations({
    page = 1,
    pageSize = 20,
    type = '',
    officerId = null,
    from = null,
    to = null,
    sort = 'created_at',
    dir = 'desc',
    q = '',
  } = {}) {
    const {
      page: pageNum,
      pageSize: limit,
      offset,
      sort: sortColumn,
      dir: sortDir,
    } = parsePagination(
      { page, pageSize, sort, dir },
      { defaultSort: 'id', allowedSorts: ALLOWED_VIOLATION_SORT_COLUMNS }
    );

    const { items, total } = await ViolationRepository.findPaginated({
      type,
      officerId,
      from,
      to,
      q,
      sort: ALLOWED_VIOLATION_SORT_COLUMNS.includes(sort) ? sortColumn : 'invalid',
      dir: sortDir,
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
   * Record a new violation and automatically generate a challan in a single transaction
   */
  static async recordViolation(
    {
      plate_no,
      vehicle_id,
      violation_type,
      location,
      officer_id,
      officer_name,
      ai_assisted = false,
    },
    actor = null
  ) {
    if (!plate_no && !vehicle_id) {
      throw AppError.badRequest(
        'Either vehicle plate number or vehicle ID must be provided.',
        'VALIDATION_ERROR'
      );
    }

    // 1. Validate violation type and determine fine amount server-side
    const fineAmount = getFineForViolation(violation_type);
    if (!fineAmount) {
      throw AppError.badRequest(
        `Invalid violation type: "${violation_type}". The violation type is not recognised or is inactive.`,
        'INVALID_VIOLATION_TYPE',
        'violation_type'
      );
    }

    // 2. Validate location
    if (!location || !String(location).trim()) {
      throw AppError.badRequest('Violation location is required.', 'MISSING_LOCATION', 'location');
    }

    // 3. Look up vehicle
    let vehicle = null;
    if (vehicle_id) {
      vehicle = await VehicleService.getVehicleById(vehicle_id);
      if (vehicle && vehicle.archived_at) {
        throw AppError.conflict(
          'This vehicle is archived. Restore it before recording new violations.',
          'VEHICLE_ARCHIVED'
        );
      }
    } else if (plate_no) {
      const norm = normalisePlate(plate_no);
      vehicle = await VehicleService.getVehicleByPlate(norm.valid ? norm.plate : plate_no);
    }

    if (!vehicle) {
      throw AppError.notFound(
        'Vehicle not registered. Register the vehicle first.',
        'VEHICLE_NOT_FOUND'
      );
    }

    const cleanLocation = location.trim();

    // 4. Atomic transaction: create violation and challan
    const result = await db.withTransaction(async (conn) => {
      const violationId = await ViolationRepository.insertInTransaction(conn, {
        vehicle_id: vehicle.id,
        violation_type,
        location: cleanLocation,
        officer_id,
        officer_name,
        fine_amount: fineAmount,
      });

      const challanNo = generateChallanNo(violationId);

      const challanId = await ChallanRepository.insertInTransaction(conn, {
        challan_no: challanNo,
        violation_id: violationId,
        vehicle_id: vehicle.id,
        total_amount: fineAmount,
      });

      return {
        violation: {
          id: violationId,
          vehicle_id: vehicle.id,
          plate_no: vehicle.plate_no,
          violation_type,
          location: cleanLocation,
          fine_amount: fineAmount,
          officer_id,
          officer_name,
        },
        challan: {
          id: challanId,
          challan_no: challanNo,
          total_amount: fineAmount,
          status: 'unpaid',
        },
      };
    });

    // Write audit logs (non-fatal if logging fails)
    const auditActor = actor || { id: officer_id, name: officer_name };
    await AuditService.logAction({
      actor_id: auditActor.id,
      actor_name: auditActor.name || auditActor.username,
      action: 'CREATE',
      entity: 'violation',
      entity_id: result.violation.id,
      details: {
        challan_no: result.challan.challan_no,
        plate_no: vehicle.plate_no,
        violation_type,
        fine_amount: fineAmount,
      },
    });

    if (ai_assisted) {
      await AuditService.logAction({
        actor_id: auditActor.id,
        actor_name: auditActor.name || auditActor.username,
        action: 'AI_SUGGESTION_ACCEPTED',
        entity: 'violation',
        entity_id: result.violation.id,
        details: {
          violation_type: result.violation.violation_type,
          plate_no: result.violation.plate_no,
        },
      });
    }

    invalidateAiCaches();

    return result;
  }
}

module.exports = ViolationService;
