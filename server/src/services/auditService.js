const AuditRepository = require('../repositories/auditRepo');
const { parsePagination } = require('../utils/pagination');
const logger = require('../utils/logger');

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
      await AuditRepository.insertLog({
        actor_id,
        actor_name,
        action,
        entity,
        entity_id: entity_id ? String(entity_id).slice(0, 100) : null,
        detailsJson,
        ip,
      });
      logger.info(`[AUDIT] ${actor_name} performed ${action} on ${entity}:${entity_id || '-'}`);
    } catch (err) {
      // Never let an audit logging failure crash the primary business transaction
      logger.error(`Failed to record audit log: ${err.message}`);
    }
  }

  /**
   * Retrieves paginated audit log entries with optional filters.
   */
  static async listAuditLogs({ page = 1, pageSize = 20, action = '', actor = '' } = {}) {
    const { page: pageNum, pageSize: limit, offset } = parsePagination({ page, pageSize });
    const { items, total } = await AuditRepository.findPaginated({ action, actor, limit, offset });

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
