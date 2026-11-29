const { pool } = require('../config/db');
const { reloadFines, getCachedFinesList } = require('../config/fines');
const AuditService = require('./auditService');

class FinesService {
  /**
   * List all fines configured in the system
   */
  static async listFines() {
    try {
      const [rows] = await pool.query(
        'SELECT id, violation_type, amount, is_active, updated_at, updated_by FROM fines ORDER BY id'
      );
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
    if (!violationType || typeof violationType !== 'string') {
      const err = new Error('Violation type is required.');
      err.status = 400;
      err.code = 'INVALID_VIOLATION_TYPE';
      throw err;
    }

    const fineAmount = parseInt(amount, 10);
    if (isNaN(fineAmount) || fineAmount <= 0 || fineAmount > 100000) {
      const err = new Error('Fine amount must be a positive integer between ₹1 and ₹1,00,000.');
      err.status = 400;
      err.code = 'INVALID_FINE_AMOUNT';
      throw err;
    }

    const [existing] = await pool.query('SELECT id, violation_type, amount FROM fines WHERE violation_type = ?', [
      violationType.trim(),
    ]);

    if (existing.length === 0) {
      const err = new Error(`Violation type "${violationType}" does not exist in fines registry.`);
      err.status = 404;
      err.code = 'NOT_FOUND';
      throw err;
    }

    const updatedBy = actor?.name || actor?.username || 'admin';

    await pool.query(
      `UPDATE fines
       SET amount = ?, is_active = ?, updated_by = ?, updated_at = NOW()
       WHERE violation_type = ?`,
      [fineAmount, is_active ? 1 : 0, updatedBy, violationType.trim()]
    );

    // Reload memory cache
    await reloadFines(pool);

    const [updatedRows] = await pool.query(
      'SELECT id, violation_type, amount, is_active, updated_at, updated_by FROM fines WHERE violation_type = ?',
      [violationType.trim()]
    );
    const updated = updatedRows[0];

    if (actor) {
      await AuditService.logAction({
        actor_id: actor.id,
        actor_name: actor.name || actor.username,
        action: 'UPDATE',
        entity: 'fine',
        entity_id: violationType.trim(),
        details: { oldAmount: existing[0].amount, newAmount: fineAmount, is_active },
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
