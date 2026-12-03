const db = require('../config/db');
const { escapeLikeString } = require('../utils/pagination');

class AuditRepository {
  static async insertLog({ actor_id, actor_name, action, entity, entity_id, detailsJson, ip }) {
    await db.pool.query(
      `INSERT INTO audit_log (actor_id, actor_name, action, entity, entity_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [actor_id, actor_name, action, entity, entity_id, detailsJson, ip]
    );
  }

  static async findPaginated({ action = '', actor = '', limit = 20, offset = 0 }) {
    const whereClauses = [];
    const params = [];

    if (action && action.trim()) {
      whereClauses.push('action = ?');
      params.push(action.trim());
    }

    if (actor && actor.trim()) {
      const term = `%${escapeLikeString(actor.trim())}%`;
      whereClauses.push('actor_name LIKE ?');
      params.push(term);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countSql = `SELECT COUNT(*) AS total FROM audit_log ${whereSql}`;
    const [countRows] = await db.pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT id, actor_id, actor_name, action, entity, entity_id, details, ip, created_at
      FROM audit_log
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `;
    const [items] = await db.pool.query(listSql, [...params, limit, offset]);
    return { items, total };
  }
}

module.exports = AuditRepository;
