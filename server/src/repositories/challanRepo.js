const db = require('../config/db');
const { escapeLikeString } = require('../utils/pagination');

class ChallanRepository {
  static async findPaginated({
    q = '',
    status = 'all',
    from = null,
    to = null,
    vehicleId = null,
    limit = 20,
    offset = 0,
  }) {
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
    const [countRows] = await db.pool.query(countSql, params);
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
    const [items] = await db.pool.query(listSql, [...params, limit, offset]);
    return { items, total };
  }

  static async getStatusCounts() {
    const [statsRows] = await db.pool.query(`
      SELECT 
        COUNT(*) AS total_all,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END), 0) AS total_paid,
        COALESCE(SUM(CASE WHEN status = 'unpaid' THEN 1 ELSE 0 END), 0) AS total_unpaid,
        COALESCE(SUM(CASE WHEN status = 'unpaid' AND issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END), 0) AS total_overdue
      FROM challans
    `);
    return statsRows[0] || {};
  }

  static async findDetailedById(id) {
    const [rows] = await db.pool.query(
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

  static async markPaidIfUnpaid(id) {
    const [result] = await db.pool.query(
      "UPDATE challans SET status = 'paid', paid_at = NOW() WHERE id = ? AND status = 'unpaid'",
      [id]
    );
    return result.affectedRows;
  }

  static async findStatusById(id) {
    const [rows] = await db.pool.query('SELECT id, status FROM challans WHERE id = ?', [id]);
    return rows[0] || null;
  }

  static async insertInTransaction(conn, { challan_no, violation_id, vehicle_id, total_amount }) {
    const [res] = await conn.query(
      `INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status)
       VALUES (?, ?, ?, ?, 'unpaid')`,
      [challan_no, violation_id, vehicle_id, total_amount]
    );
    return res.insertId;
  }
}

module.exports = ChallanRepository;
