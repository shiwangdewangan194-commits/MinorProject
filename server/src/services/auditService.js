const { pool } = require('../config/db');
const logger = require('../utils/logger');

function escapeLikeString(str) {
  return str.replace(/([%_\\])/g, '\\$1');
}

class AuditService {
  /**
   * Records a user/system action in the audit_log table.
   */
  static async logAction({
    actor_id = null,
    actor_name = 'System',
    action,
    entity,
    entity_id = null,
    details = null,
    ip = null,
  }) {
    if (!action || !entity) {
      logger.warn('Audit log called without required action or entity');
      return;
    }

    try {
      const detailsJson = details ? JSON.stringify(details) : null;
      await pool.query(
        `INSERT INTO audit_log (actor_id, actor_name, action, entity, entity_id, details, ip)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [actor_id, actor_name, action, entity, entity_id ? String(entity_id) : null, detailsJson, ip]
      );
      logger.info(`[AUDIT] ${actor_name} performed ${action} on ${entity}:${entity_id || '-'}`);
    } catch (err) {
      // Never let an audit logging failure crash the primary business transaction
      logger.error(`Failed to record audit log: ${err.message}`);
    }
  }

  /**
   * Retrieves paginated audit log entries with optional filters.
   */
  static async listAuditLogs({ page = 1, pageSize = 20, action = '', actor = '' }) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(pageSize, 10) || 20));
    const offset = (pageNum - 1) * limit;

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
    const [countRows] = await pool.query(countSql, params);
    const total = countRows[0].total;

    const listSql = `
      SELECT id, actor_id, actor_name, action, entity, entity_id, details, ip, created_at
      FROM audit_log
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `;

    const [items] = await pool.query(listSql, [...params, limit, offset]);

    // Parse JSON details if string
    const parsedItems = items.map((item) => {
      let detailsParsed = item.details;
      if (typeof item.details === 'string') {
        try {
          detailsParsed = JSON.parse(item.details);
        } catch {
          detailsParsed = item.details;
        }
      }
      return {
        ...item,
        details: detailsParsed,
      };
    });

    return {
      items: parsedItems,
      total,
      page: pageNum,
      pageSize: limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }
}

module.exports = AuditService;
