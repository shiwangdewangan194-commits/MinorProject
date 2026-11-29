const db = require('../config/db');
const { getFineForViolation } = require('../config/fines');
const { normalisePlate } = require('../utils/plate');
const { generateChallanNo } = require('../utils/challanNo');
const VehicleService = require('./vehicleService');
const AuditService = require('./auditService');

const ALLOWED_SORT_COLUMNS = {
  id: 'v.id',
  created_at: 'v.created_at',
  fine_amount: 'v.fine_amount',
  violation_type: 'v.violation_type',
  location: 'v.location',
  officer_name: 'v.officer_name',
  plate_no: 'veh.plate_no',
};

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
  }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(pageSize, 10) || 20));
    const offset = (pageNum - 1) * limit;

    const whereClauses = [];
    const params = [];

    if (type && type.trim()) {
      whereClauses.push('v.violation_type = ?');
      params.push(type.trim());
    }

    if (officerId) {
      whereClauses.push('v.officer_id = ?');
      params.push(parseInt(officerId, 10));
    }

    if (from) {
      whereClauses.push('v.created_at >= ?');
      params.push(`${from} 00:00:00`);
    }

    if (to) {
      whereClauses.push('v.created_at <= ?');
      params.push(`${to} 23:59:59`);
    }

    if (q && q.trim()) {
      const term = `%${q.trim().replace(/([%_\\])/g, '\\$1')}%`;
      whereClauses.push('(veh.plate_no LIKE ? OR v.location LIKE ? OR veh.owner_name LIKE ?)');
      params.push(term, term, term);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    // Validate sort and direction
    const sortColumn = ALLOWED_SORT_COLUMNS[sort] || 'v.id';
    const sortDir = String(dir).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const countSql = `
      SELECT COUNT(*) AS total 
      FROM violations v
      INNER JOIN vehicles veh ON v.vehicle_id = veh.id
      ${whereSql}
    `;
    const [countRows] = await db.pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT 
        v.id,
        v.violation_type,
        v.location,
        v.fine_amount,
        v.created_at,
        v.officer_id,
        v.officer_name,
        veh.id AS vehicle_id,
        veh.plate_no,
        veh.owner_name,
        veh.vehicle_type,
        c.id AS challan_id,
        c.challan_no,
        c.status AS challan_status,
        c.paid_at
      FROM violations v
      INNER JOIN vehicles veh ON v.vehicle_id = veh.id
      LEFT JOIN challans c ON c.violation_id = v.id
      ${whereSql}
      ORDER BY ${sortColumn} ${sortDir}
      LIMIT ? OFFSET ?
    `;

    const [items] = await db.pool.query(listSql, [...params, limit, offset]);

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
    { plate_no, vehicle_id, violation_type, location, officer_id, officer_name },
    actor = null
  ) {
    // 1. Validate violation type and determine fine amount server-side
    const fineAmount = getFineForViolation(violation_type);
    if (!fineAmount) {
      const err = new Error(
        `Invalid violation type: "${violation_type}". The violation type is not recognised or is inactive.`
      );
      err.status = 400;
      err.code = 'INVALID_VIOLATION_TYPE';
      throw err;
    }

    // 2. Validate location
    if (!location || !String(location).trim()) {
      const err = new Error('Violation location is required.');
      err.status = 400;
      err.code = 'MISSING_LOCATION';
      throw err;
    }

    // 3. Look up vehicle
    let vehicle = null;
    if (vehicle_id) {
      vehicle = await VehicleService.getVehicleById(vehicle_id);
    } else if (plate_no) {
      const norm = normalisePlate(plate_no);
      vehicle = await VehicleService.getVehicleByPlate(norm.valid ? norm.plate : plate_no);
    }

    if (!vehicle) {
      const err = new Error('Vehicle not registered. Register the vehicle first.');
      err.status = 404;
      err.code = 'VEHICLE_NOT_FOUND';
      throw err;
    }

    // 4. Atomic transaction: create violation and challan
    const result = await db.withTransaction(async (conn) => {
      const [vRes] = await conn.query(
        `INSERT INTO violations (vehicle_id, violation_type, location, officer_id, officer_name, fine_amount)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [vehicle.id, violation_type, location.trim(), officer_id, officer_name, fineAmount]
      );

      const violationId = vRes.insertId;
      const challanNo = generateChallanNo(violationId);

      const [cRes] = await conn.query(
        `INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status)
         VALUES (?, ?, ?, ?, 'unpaid')`,
        [challanNo, violationId, vehicle.id, fineAmount]
      );

      return {
        violation: {
          id: violationId,
          vehicle_id: vehicle.id,
          plate_no: vehicle.plate_no,
          violation_type,
          location: location.trim(),
          fine_amount: fineAmount,
          officer_id,
          officer_name,
        },
        challan: {
          id: cRes.insertId,
          challan_no: challanNo,
          total_amount: fineAmount,
          status: 'unpaid',
        },
      };
    });

    // Write audit log
    const auditActor = actor || { id: officer_id, name: officer_name };
    await AuditService.logAction({
      actor_id: auditActor.id,
      actor_name: auditActor.name,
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

    return result;
  }
}

module.exports = ViolationService;
