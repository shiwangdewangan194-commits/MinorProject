const ChallanRepository = require('../repositories/challanRepo');
const { parsePagination } = require('../utils/pagination');
const AppError = require('../utils/appError');
const AuditService = require('./auditService');
const { invalidateAiCaches } = require('./aiService');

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
  } = {}) {
    const { page: pageNum, pageSize: limit, offset } = parsePagination({ page, pageSize });

    const { items, total } = await ChallanRepository.findPaginated({
      q,
      status,
      from,
      to,
      vehicleId,
      limit,
      offset,
    });

    const stats = await ChallanRepository.getStatusCounts();

    return {
      items,
      total,
      page: pageNum,
      pageSize: limit,
      totalPages: Math.ceil(total / limit) || 1,
      counts: {
        all: Number(stats.total_all) || 0,
        paid: Number(stats.total_paid) || 0,
        unpaid: Number(stats.total_unpaid) || 0,
        overdue: Number(stats.total_overdue) || 0,
      },
    };
  }

  /**
   * Get single challan details (for receipt and inspect)
   */
  static async getChallanById(id, { required = false } = {}) {
    const challan = await ChallanRepository.findDetailedById(id);
    if (required && !challan) {
      throw AppError.notFound('Challan not found', 'NOT_FOUND');
    }
    return challan;
  }

  /**
   * Pay a single challan
   * Protected with conditional update: WHERE id = ? AND status = 'unpaid'
   */
  static async payChallan(id, actor = null) {
    const affectedRows = await ChallanRepository.markPaidIfUnpaid(id);

    if (affectedRows === 0) {
      const existing = await ChallanRepository.findStatusById(id);
      if (!existing) {
        throw AppError.notFound('Challan not found.', 'NOT_FOUND');
      }
      throw AppError.conflict('This challan is already paid.', 'ALREADY_PAID');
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

    invalidateAiCaches();

    return paidChallan;
  }

  /**
   * Bulk pay multiple challans independently
   * Returns succeeded and failed items
   */
  static async bulkPayChallans(ids = [], actor = null) {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw AppError.badRequest('At least one challan ID is required.', 'VALIDATION_ERROR', 'ids');
    }

    if (ids.length > 50) {
      throw AppError.badRequest(
        'Maximum 50 challans can be paid in a single bulk request.',
        'LIMIT_EXCEEDED',
        'ids'
      );
    }

    const succeeded = [];
    const failed = [];

    for (const rawId of ids) {
      const id = parseInt(rawId, 10);
      if (!id || id < 1) {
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
        entity_id: `bulk:${succeeded.length}`,
        details: {
          challanIds: succeeded.map((s) => s.id),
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
