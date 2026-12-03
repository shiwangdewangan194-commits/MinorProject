const db = require('../config/db');
const { reloadFines, getCachedFinesList } = require('../config/fines');
const FinesRepository = require('../repositories/finesRepo');
const { validatePositiveFineAmount } = require('../validators/common');
const AppError = require('../utils/appError');
const AuditService = require('./auditService');

/**
 * express-validator's isBoolean() accepts the strings 'true'/'false'/'1'/'0', and
 * Boolean('false') is true. Parse explicitly so a string 'false' really deactivates.
 */
function parseBooleanFlag(value) {
  if (typeof value === 'string') {
    return !['false', '0', 'no', 'off', ''].includes(value.trim().toLowerCase());
  }
  return Boolean(value);
}

class FinesService {
  /**
   * List all fines configured in the system
   */
  static async listFines() {
    try {
      const rows = await FinesRepository.findAll();
      if (rows && rows.length > 0) {
        return rows.map((r) => ({
          ...r,
          amount: Number(r.amount),
          is_active: Boolean(r.is_active),
        }));
      }
    } catch {
      // Degraded fallback
    }
    return getCachedFinesList();
  }

  /**
   * Update fine amount and status (Admin only)
   */
  static async updateFine(violationType, { amount, is_active = true }, actor = null) {
    if (!violationType || typeof violationType !== 'string' || !violationType.trim()) {
      throw AppError.badRequest('Violation type is required.', 'INVALID_VIOLATION_TYPE', 'type');
    }

    const cleanType = violationType.trim();
    const fineAmount = validatePositiveFineAmount(amount, { min: 1, max: 100000, field: 'amount' });

    const existing = await FinesRepository.findByType(cleanType);
    if (!existing) {
      throw AppError.notFound(
        `Violation type "${cleanType}" does not exist in fines registry.`,
        'NOT_FOUND'
      );
    }

    const updatedBy = actor?.name || actor?.username || 'admin';

    await FinesRepository.updateByType(cleanType, {
      amount: fineAmount,
      isActive: parseBooleanFlag(is_active),
      updatedBy,
    });

    await reloadFines(db.pool);

    const updated = await FinesRepository.findByType(cleanType);

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'UPDATE',
        entity: 'fine',
        entity_id: cleanType,
        details: {
          oldAmount: existing.amount,
          newAmount: fineAmount,
          is_active: parseBooleanFlag(is_active),
        },
      });
    }

    return {
      ...updated,
      amount: Number(updated.amount),
      is_active: Boolean(updated.is_active),
    };
  }
}

module.exports = FinesService;
