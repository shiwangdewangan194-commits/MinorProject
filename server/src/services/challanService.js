const { pool } = require('../config/db');
const AuditService = require('./auditService');

function escapeLikeString(str) {
  return str.replace(/([%_\\])/g, '\\$1');
}

class ChallanService {
  /**
   * List challans with search, status filtering, date range, vehicle filtering, and counts
   */
  static async listChallans({
    q = '',
    status = 'all',
    from = null,
    to = null,
    vehicleId = null,
    page = 1,
    pageSize = 20,
  }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(pageSize, 10) || 20));
    const offset = (pageNum - 1) * limit;

    const conditions = [];
    const params = [];

    if (q && q.trim()) {
      const term = `%${escapeLikeString(q.trim())}%`;
      conditions.push('(c.challan_no LIKE ? OR veh.plate_no LIKE ? OR veh.owner_name LIKE ?)');
      params.push(term, term, term);
    }

    if (status === 'paid' || status === 'unpaid') {
      conditions.push('c.status = ?');
      params.push(status);
    } else if (status === 'overdue') {
      conditions.push("c.status = 'unpaid' AND c.issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY)");
    }

    if (vehicleId) {
      conditions.push('c.vehicle_id = ?');
      params.push(parseInt(vehicleId, 10));
    }

    if (from) {
      conditions.push('c.issued_at >= ?');
      params.push(`${from} 00:00:00`);
    }

    if (to) {
      conditions.push('c.issued_at <= ?');
      params.push(`${to} 23:59:59`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `
      SELECT COUNT(*) AS total
      FROM challans c
      INNER JOIN vehicles veh ON c.vehicle_id = veh.id
      ${whereClause}
    `;
    const [countRows] = await pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT 
        c.id,
        c.challan_no,
        c.violation_id,
        c.vehicle_id,
        c.total_amount,
        c.status,
        c.issued_at,
        c.paid_at,
        veh.plate_no,
        veh.owner_name,
        veh.owner_phone,
        veh.vehicle_type,
        v.violation_type,
        v.location,
        v.officer_name
      FROM challans c
      INNER JOIN vehicles veh ON c.vehicle_id = veh.id
      INNER JOIN violations v ON c.violation_id = v.id
      ${whereClause}
      ORDER BY c.id DESC
      LIMIT ? OFFSET ?
    `;
    const [items] = await pool.query(listSql, [...params, limit, offset]);

    // Fetch total status counts for filter tabs
    const [statsRows] = await pool.query(`
      SELECT 
        COUNT(*) AS total_all,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN status = 'unpaid' THEN 1 ELSE 0 END), 0) AS total_unpaid,
        COALESCE(SUM(CASE WHEN status = 'unpaid' AND issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END), 0) AS total_overdue
      FROM challans
    `);

    return {
      items,
      total,
      page: pageNum,
      pageSize: limit,
      totalPages: Math.ceil(total / limit) || 1,
      counts: {
        all: Number(statsRows[0].total_all) || 0,
        paid: Number(statsRows[0].total_paid) || 0,
        unpaid: Number(statsRows[0].total_unpaid) || 0,
        overdue: Number(statsRows[0].total_overdue) || 0,
      },
    };
  }

  /**
   * Get single challan details (for receipt and inspect)
   */
  static async getChallanById(id) {
    const [rows] = await pool.query(
      `SELECT 
        c.id,
        c.challan_no,
        c.violation_id,
        c.vehicle_id,
        c.total_amount,
        c.status,
        c.issued_at,
        c.paid_at,
        veh.plate_no,
        veh.owner_name,
        veh.owner_cnic,
        veh.owner_phone,
        veh.vehicle_type,
        veh.vehicle_model,
        veh.vehicle_color,
        v.violation_type,
        v.location,
        v.fine_amount,
        v.officer_name,
        v.officer_id,
        adm.badge_no AS officer_badge,
        adm.zone AS officer_zone
      FROM challans c
      INNER JOIN vehicles veh ON c.vehicle_id = veh.id
      INNER JOIN violations v ON c.violation_id = v.id
      LEFT JOIN admins adm ON v.officer_id = adm.id
      WHERE c.id = ?`,
      [id]
    );

    return rows[0] || null;
  }

  /**
   * Pay a single challan
   * Protected with conditional update: WHERE id = ? AND status = 'unpaid'
   */
  static async payChallan(id, actor = null) {
    // Attempt conditional update directly
    const [result] = await pool.query(
      "UPDATE challans SET status = 'paid', paid_at = NOW() WHERE id = ? AND status = 'unpaid'",
      [id]
    );

    if (result.affectedRows === 0) {
      const [check] = await pool.query('SELECT id, status FROM challans WHERE id = ?', [id]);
      if (check.length === 0) {
        const err = new Error('Challan not found.');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      const err = new Error('This challan is already paid.');
      err.status = 409;
      err.code = 'ALREADY_PAID';
      throw err;
    }

    const paidChallan = await this.getChallanById(id);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'PAY',
        entity: 'challan',
        entity_id: id,
        details: {
          challan_no: paidChallan?.challan_no,
          plate_no: paidChallan?.plate_no,
          amount: paidChallan?.total_amount,
        },
      });
    }

    return paidChallan;
  }

  /**
   * Bulk pay multiple challans independently
   * Returns succeeded and failed items
   */
  static async bulkPayChallans(ids = [], actor = null) {
    if (!Array.isArray(ids) || ids.length === 0) {
      const err = new Error('At least one challan ID is required.');
      err.status = 400;
      err.code = 'VALIDATION_ERROR';
      throw err;
    }

    if (ids.length > 50) {
      const err = new Error('Maximum 50 challans can be paid in a single bulk request.');
      err.status = 400;
      err.code = 'LIMIT_EXCEEDED';
      throw err;
    }

    const succeeded = [];
    const failed = [];

    for (const rawId of ids) {
      const id = parseInt(rawId, 10);
      if (!id) {
        failed.push({ id: rawId, error: 'INVALID_ID', message: 'Invalid challan ID' });
        continue;
      }

      try {
        const paid = await this.payChallan(id, actor);
        succeeded.push({
          id: paid.id,
          challan_no: paid.challan_no,
          plate_no: paid.plate_no,
          amount: paid.total_amount,
        });
      } catch (itemErr) {
        failed.push({
          id,
          error: itemErr.code || 'PAYMENT_FAILED',
          message: itemErr.message || 'Payment processing failed',
        });
      }
    }

    if (actor && succeeded.length > 0) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'BULK_PAY',
        entity: 'challan',
        entity_id: succeeded.map((s) => s.id).join(','),
        details: {
          totalSucceeded: succeeded.length,
          totalFailed: failed.length,
          succeededChallans: succeeded.map((s) => s.challan_no),
        },
      });
    }

    return {
      succeeded,
      failed,
      totalSucceeded: succeeded.length,
      totalFailed: failed.length,
    };
  }
}

module.exports = ChallanService;
