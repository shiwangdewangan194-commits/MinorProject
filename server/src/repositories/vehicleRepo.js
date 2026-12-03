const db = require('../config/db');
const { escapeLikeString } = require('../utils/pagination');

class VehicleRepository {
  static async findPaginated({ q = '', includeArchived = false, limit = 20, offset = 0 }) {
    const conditions = [];
    const params = [];

    if (!includeArchived) {
      conditions.push('archived_at IS NULL');
    }

    if (q && q.trim()) {
      const term = `%${escapeLikeString(q.trim())}%`;
      conditions.push('(plate_no LIKE ? OR owner_name LIKE ?)');
      params.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) AS total FROM vehicles ${whereClause}`;
    const [countRows] = await db.pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at
      FROM vehicles
      ${whereClause}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `;
    const [items] = await db.pool.query(listSql, [...params, limit, offset]);

    return { items, total };
  }

  static async findById(id) {
    const [rows] = await db.pool.query(
      'SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at FROM vehicles WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async findByPlate(plateNo, includeArchived = false) {
    const sql = `
      SELECT id, plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color, archived_at, created_at
      FROM vehicles
      WHERE plate_no = ? ${includeArchived ? '' : 'AND archived_at IS NULL'}
    `;
    const [rows] = await db.pool.query(sql, [plateNo]);
    return rows[0] || null;
  }

  static async create({
    plate_no,
    owner_name,
    owner_cnic,
    owner_phone,
    vehicle_type,
    vehicle_model,
    vehicle_color,
  }) {
    const [result] = await db.pool.query(
      `INSERT INTO vehicles (plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color]
    );
    return result.insertId;
  }

  static async countViolations(vehicleId) {
    const [rows] = await db.pool.query(
      'SELECT COUNT(*) AS count FROM violations WHERE vehicle_id = ?',
      [vehicleId]
    );
    return rows[0].count;
  }

  static async countUnpaidChallans(vehicleId) {
    const [rows] = await db.pool.query(
      "SELECT COUNT(*) AS count FROM challans WHERE vehicle_id = ? AND status = 'unpaid'",
      [vehicleId]
    );
    return rows[0].count;
  }

  static async updateById(
    id,
    { plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color }
  ) {
    await db.pool.query(
      `UPDATE vehicles
       SET plate_no = ?, owner_name = ?, owner_cnic = ?, owner_phone = ?, vehicle_type = ?, vehicle_model = ?, vehicle_color = ?
       WHERE id = ?`,
      [
        plate_no,
        owner_name,
        owner_cnic,
        owner_phone,
        vehicle_type,
        vehicle_model,
        vehicle_color,
        id,
      ]
    );
  }

  static async findHistoryViolations(vehicleId) {
    const [rows] = await db.pool.query(
      `SELECT v.id, v.violation_type, v.location, v.officer_id, v.officer_name, v.fine_amount, v.created_at,
              c.id AS challan_id, c.challan_no, c.status AS challan_status, c.paid_at
       FROM violations v
       LEFT JOIN challans c ON c.violation_id = v.id
       WHERE v.vehicle_id = ?
       ORDER BY v.id DESC`,
      [vehicleId]
    );
    return rows;
  }

  static async findHistoryChallans(vehicleId) {
    const [rows] = await db.pool.query(
      `SELECT id, challan_no, violation_id, total_amount, status, issued_at, paid_at
       FROM challans
       WHERE vehicle_id = ?
       ORDER BY id DESC`,
      [vehicleId]
    );
    return rows;
  }

  static async setArchived(id, archived) {
    await db.pool.query(
      archived
        ? 'UPDATE vehicles SET archived_at = NOW() WHERE id = ?'
        : 'UPDATE vehicles SET archived_at = NULL WHERE id = ?',
      [id]
    );
  }

  static async deleteById(id) {
    await db.pool.query('DELETE FROM vehicles WHERE id = ?', [id]);
  }
}

module.exports = VehicleRepository;
