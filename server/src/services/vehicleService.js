const { pool } = require('../config/db');
const { validateVehiclePlate, validateOwnerPhone, validateOwnerCnic } = require('../utils/validators');
const { normalisePlate } = require('../utils/plate');
const AuditService = require('./auditService');

function escapeLikeString(str) {
  return str.replace(/([%_\\])/g, '\\$1');
}

class VehicleService {
  /**
   * Search and list vehicles with pagination
   * By default, excludes archived vehicles unless includeArchived is true.
   */
  static async listVehicles({ q = '', page = 1, pageSize = 20, includeArchived = false }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(pageSize, 10) || 20));
    const offset = (pageNum - 1) * limit;

    const whereClauses = [];
    const params = [];

    if (!includeArchived) {
      whereClauses.push('archived_at IS NULL');
    }

    if (q && q.trim()) {
      const term = `%${escapeLikeString(q.trim())}%`;
      whereClauses.push('(plate_no LIKE ? OR owner_name LIKE ?)');
      params.push(term, term);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) AS total FROM vehicles ${whereSql}`;
    const [countRows] = await pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at
      FROM vehicles
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `;
    const [items] = await pool.query(listSql, [...params, limit, offset]);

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
  static async getVehicleById(id) {
    const [rows] = await pool.query(
      `SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at
       FROM vehicles WHERE id = ?`,
      [id]
    );
    return rows[0] || null;
  }

  /**
   * Find vehicle by plate number (excludes archived for autocomplete)
   */
  static async getVehicleByPlate(plateNo, includeArchived = false) {
    const norm = normalisePlate(plateNo);
    const targetPlate = norm.valid ? norm.plate : plateNo.trim().toUpperCase();
    const sql = `
      SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at
      FROM vehicles
      WHERE plate_no = ? ${includeArchived ? '' : 'AND archived_at IS NULL'}
    `;
    const [rows] = await pool.query(sql, [targetPlate]);
    return rows[0] || null;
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
      const [result] = await pool.query(
        `INSERT INTO vehicles (plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          validPlate,
          owner_name.trim(),
          validCnic,
          validPhone,
          vehicle_type,
          vehicle_model ? vehicle_model.trim() : null,
          vehicle_color ? vehicle_color.trim() : null,
        ]
      );

      const created = await this.getVehicleById(result.insertId);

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
        const error = new Error('This vehicle is already registered.');
        error.status = 409;
        error.code = 'DUPLICATE_PLATE';
        throw error;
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
      const err = new Error('Vehicle not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const validPlate = validateVehiclePlate(plate_no);
    const validPhone = validateOwnerPhone(owner_phone);
    const validCnic = validateOwnerCnic(owner_cnic);

    // Rule: plate may be changed only if the vehicle has no violations
    if (validPlate !== existing.plate_no) {
      const [vRows] = await pool.query('SELECT COUNT(*) AS count FROM violations WHERE vehicle_id = ?', [id]);
      if (vRows[0].count > 0) {
        const err = new Error('Plate number cannot be changed because this vehicle already has recorded violations.');
        err.status = 409;
        err.code = 'PLATE_CHANGE_BLOCKED';
        throw err;
      }
    }

    try {
      await pool.query(
        `UPDATE vehicles
         SET plate_no = ?, owner_name = ?, owner_cnic = ?, owner_phone = ?, vehicle_type = ?, vehicle_model = ?, vehicle_color = ?
         WHERE id = ?`,
        [
          validPlate,
          owner_name.trim(),
          validCnic,
          validPhone,
          vehicle_type,
          vehicle_model ? vehicle_model.trim() : null,
          vehicle_color ? vehicle_color.trim() : null,
          id,
        ]
      );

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
        const error = new Error('This vehicle plate is already registered to another vehicle.');
        error.status = 409;
        error.code = 'DUPLICATE_PLATE';
        throw error;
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
      const err = new Error('Vehicle not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    // Violations with officer name
    const [violations] = await pool.query(
      `SELECT v.id, v.violation_type, v.location, v.officer_id, v.officer_name, v.fine_amount, v.created_at,
              c.id AS challan_id, c.challan_no, c.status AS challan_status, c.paid_at
       FROM violations v
       LEFT JOIN challans c ON c.violation_id = v.id
       WHERE v.vehicle_id = ?
       ORDER BY v.id DESC`,
      [id]
    );

    // Challans
    const [challans] = await pool.query(
      `SELECT id, challan_no, violation_id, total_amount, status, issued_at, paid_at
       FROM challans
       WHERE vehicle_id = ?
       ORDER BY id DESC`,
      [id]
    );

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
      const err = new Error('Vehicle not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    await pool.query('UPDATE vehicles SET archived_at = NOW() WHERE id = ?', [id]);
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
      const err = new Error('Vehicle not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    await pool.query('UPDATE vehicles SET archived_at = NULL WHERE id = ?', [id]);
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
      const err = new Error('Vehicle not found.');
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    // Check unpaid challans
    const [unpaid] = await pool.query(
      "SELECT COUNT(*) AS count FROM challans WHERE vehicle_id = ? AND status = 'unpaid'",
      [id]
    );
    if (unpaid[0].count > 0) {
      const err = new Error(
        `Cannot delete vehicle with active unpaid challans (${unpaid[0].count} pending). Clear all dues first or archive the vehicle.`
      );
      err.status = 409;
      err.code = 'UNPAID_CHALLANS_EXIST';
      throw err;
    }

    // Check violations history
    const [violationRows] = await pool.query(
      'SELECT COUNT(*) AS count FROM violations WHERE vehicle_id = ?',
      [id]
    );
    const violationCount = violationRows[0].count;
    if (violationCount > 0) {
      const err = new Error(
        `This vehicle has ${violationCount} recorded violation(s), so it will be archived instead of deleted.`
      );
      err.status = 409;
      err.code = 'VEHICLE_HAS_VIOLATIONS';
      err.details = { violationCount, shouldArchive: true };
      throw err;
    }

    try {
      await pool.query('DELETE FROM vehicles WHERE id = ?', [id]);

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
        const error = new Error(
          'Cannot delete vehicle because related records exist. Archive the vehicle instead.'
        );
        error.status = 409;
        error.code = 'VEHICLE_HAS_VIOLATIONS';
        throw error;
      }
      throw err;
    }
  }
}

module.exports = VehicleService;
