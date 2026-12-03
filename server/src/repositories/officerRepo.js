const db = require('../config/db');
const { seedData } = require('../db/seed');

class OfficerRepository {
  static async findAllWithViolationCounts() {
    const [rows] = await db.pool.query(`
      SELECT 
        a.id,
        a.username,
        a.name,
        a.role,
        a.badge_no,
        a.zone,
        a.created_at,
        COUNT(v.id) AS violations_count,
        COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.total_amount ELSE 0 END), 0) AS total_collected
      FROM admins a
      LEFT JOIN violations v ON a.id = v.officer_id
      LEFT JOIN challans c ON v.id = c.violation_id
      GROUP BY a.id, a.username, a.name, a.role, a.badge_no, a.zone, a.created_at
      ORDER BY a.role ASC, a.name ASC
    `);
    return rows;
  }

  static async findAuthByUsername(username) {
    const [rows] = await db.pool.query(
      'SELECT id, username, password_hash, name, role, badge_no, zone FROM admins WHERE username = ?',
      [username]
    );
    return rows[0] || null;
  }

  static async findAuthById(id) {
    const [rows] = await db.pool.query(
      'SELECT id, username, password_hash, name FROM admins WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async findPublicById(id) {
    const [rows] = await db.pool.query(
      'SELECT id, username, name, role, badge_no, zone, created_at FROM admins WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  }

  static async create({ username, password_hash, name, role, badge_no, zone }) {
    const [res] = await db.pool.query(
      `INSERT INTO admins (username, password_hash, name, role, badge_no, zone)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, password_hash, name, role, badge_no, zone]
    );
    return res.insertId;
  }

  static async updateZone(id, zone) {
    await db.pool.query('UPDATE admins SET zone = ? WHERE id = ?', [zone, id]);
  }

  static async countViolations(officerId) {
    const [rows] = await db.pool.query(
      'SELECT COUNT(*) AS count FROM violations WHERE officer_id = ?',
      [officerId]
    );
    return rows[0].count;
  }

  static async deleteById(id) {
    await db.pool.query('DELETE FROM admins WHERE id = ?', [id]);
  }

  static async updatePasswordHash(userId, newHash) {
    await db.pool.query('UPDATE admins SET password_hash = ? WHERE id = ?', [newHash, userId]);
  }

  /**
   * Invalidate stored sessions that belong to a user. Matches the exact serialized
   * `"user":{"id":<n>,` prefix so that user 1 does not also match users 10, 11, ...
   * The caller's current session (if given) is kept so they are not logged out
   * by their own password change.
   */
  static async deleteUserSessions(userId, exceptSessionId = null) {
    const numericId = parseInt(userId, 10);
    if (!Number.isInteger(numericId)) return;
    const pattern = `%"user":{"id":${numericId},%`;
    if (exceptSessionId) {
      await db.pool.query('DELETE FROM sessions WHERE data LIKE ? AND session_id <> ?', [
        pattern,
        String(exceptSessionId),
      ]);
    } else {
      await db.pool.query('DELETE FROM sessions WHERE data LIKE ?', [pattern]);
    }
  }

  static async resetDemoDatasetInTransaction(conn) {
    await conn.query('SET FOREIGN_KEY_CHECKS = 0');
    try {
      await conn.query('TRUNCATE TABLE challans');
      await conn.query('TRUNCATE TABLE violations');
      await conn.query('TRUNCATE TABLE vehicles');
      await conn.query('TRUNCATE TABLE admins');
      await conn.query('TRUNCATE TABLE audit_log');
      await conn.query('TRUNCATE TABLE fines');
      await conn.query('TRUNCATE TABLE ai_events');
      await conn.query('TRUNCATE TABLE ai_usage');
    } finally {
      // FOREIGN_KEY_CHECKS is per-connection: always restore it before the pooled
      // connection is released, even if a TRUNCATE fails half way.
      await conn.query('SET FOREIGN_KEY_CHECKS = 1');
    }
    await seedData(conn);
  }
}

module.exports = OfficerRepository;
