const db = require('../config/db');
const { escapeLikeString } = require('../utils/pagination');

const SORT_COLUMN_MAP = {
  id: 'v.id',
  created_at: 'v.created_at',
  fine_amount: 'v.fine_amount',
  violation_type: 'v.violation_type',
  location: 'v.location',
  officer_name: 'v.officer_name',
  plate_no: 'veh.plate_no',
};

class ViolationRepository {
  static async findPaginated({
    type = '',
    officerId = null,
    from = null,
    to = null,
    q = '',
    sort = 'created_at',
    dir = 'DESC',
    limit = 20,
    offset = 0,
  }) {
    const conditions = [];
    const params = [];

    if (type && type.trim()) {
      conditions.push('v.violation_type = ?');
      params.push(type.trim());
    }

    if (officerId) {
      conditions.push('v.officer_id = ?');
      params.push(parseInt(officerId, 10));
    }

    if (from) {
      conditions.push('v.created_at >= ?');
      params.push(`${from} 00:00:00`);
    }

    if (to) {
      conditions.push('v.created_at <= ?');
      params.push(`${to} 23:59:59`);
    }

    if (q && q.trim()) {
      const term = `%${escapeLikeString(q.trim())}%`;
      conditions.push('(veh.plate_no LIKE ? OR v.location LIKE ? OR veh.owner_name LIKE ?)');
      params.push(term, term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderByCol = SORT_COLUMN_MAP[sort] || 'v.id';
    const orderDir = dir === 'ASC' ? 'ASC' : 'DESC';

    const countSql = `
      SELECT COUNT(*) AS total
      FROM violations v
      INNER JOIN vehicles veh ON v.vehicle_id = veh.id
      ${whereClause}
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
      ${whereClause}
      ORDER BY ${orderByCol} ${orderDir}
      LIMIT ? OFFSET ?
    `;

    const [items] = await db.pool.query(listSql, [...params, limit, offset]);
    return { items, total };
  }

  static async insertInTransaction(
    conn,
    { vehicle_id, violation_type, location, officer_id, officer_name, fine_amount }
  ) {
    const [res] = await conn.query(
      `INSERT INTO violations (vehicle_id, violation_type, location, officer_id, officer_name, fine_amount)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [vehicle_id, violation_type, location, officer_id, officer_name, fine_amount]
    );
    return res.insertId;
  }
}

module.exports = ViolationRepository;
