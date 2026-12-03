const db = require('../config/db');

class FinesRepository {
  static async findAll() {
    const [rows] = await db.pool.query(
      'SELECT id, violation_type, amount, is_active, updated_at, updated_by FROM fines ORDER BY id'
    );
    return rows;
  }

  static async findByType(violationType) {
    const [rows] = await db.pool.query(
      'SELECT id, violation_type, amount, is_active, updated_at, updated_by FROM fines WHERE violation_type = ?',
      [violationType]
    );
    return rows[0] || null;
  }

  static async updateByType(violationType, { amount, isActive, updatedBy }) {
    await db.pool.query(
      `UPDATE fines
       SET amount = ?, is_active = ?, updated_by = ?, updated_at = NOW()
       WHERE violation_type = ?`,
      [amount, isActive ? 1 : 0, updatedBy, violationType]
    );
  }
}

module.exports = FinesRepository;
