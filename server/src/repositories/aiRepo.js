const db = require('../config/db');

class AiRepository {
  static async incrementMonthlyUsage({ userId, month, monthlyLimit }) {
    const [result] = await db.pool.query(
      `INSERT INTO ai_usage (user_id, month, request_count)
       VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE
         request_count = IF(request_count < ?, request_count + 1, request_count)`,
      [userId, month, monthlyLimit]
    );
    return result.affectedRows;
  }

  static async insertEvent({ type, userId, outcome, confidence, suggestedType }) {
    await db.pool.query(
      'INSERT INTO ai_events (type, user_id, outcome, confidence, suggested_type) VALUES (?, ?, ?, ?, ?)',
      [type, userId, outcome, confidence, suggestedType]
    );
  }

  static async findMetricsEvents() {
    const [rows] = await db.pool.query(
      "SELECT type, outcome, confidence FROM ai_events WHERE outcome IN ('accepted', 'rejected', 'edited', 'ignored')"
    );
    return rows;
  }

  static async getAnomalySourceData(periodDays) {
    const [vehicles] = await db.pool.query(
      'SELECT id, plate_no, archived_at FROM vehicles WHERE archived_at IS NULL'
    );
    const [violations] = await db.pool.query(
      'SELECT id, vehicle_id, violation_type, location, officer_id, created_at FROM violations WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)',
      [periodDays]
    );
    const [officers] = await db.pool.query(
      "SELECT id, username, name, badge_no, zone FROM admins WHERE role = 'officer'"
    );
    const [challans] = await db.pool.query(
      `SELECT c.id, c.status, c.total_amount, c.issued_at, v.officer_id, v.location, a.zone, a.name AS officer_name
       FROM challans c
       JOIN violations v ON c.violation_id = v.id
       LEFT JOIN admins a ON v.officer_id = a.id
       WHERE c.issued_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
      [periodDays]
    );

    return { vehicles, violations, officers, challans };
  }

  static async getExecutiveSummaryAggregates() {
    const [aggRows] = await db.pool.query(`
      SELECT
        (SELECT COUNT(*) FROM vehicles WHERE archived_at IS NULL) AS totalVehicles,
        (SELECT COUNT(*) FROM violations) AS totalViolations,
        (SELECT COUNT(*) FROM challans WHERE status = 'paid') AS paidChallans,
        (SELECT COUNT(*) FROM challans WHERE status = 'unpaid') AS unpaidChallans,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected
    `);
    const [topViolationRows] = await db.pool.query(`
      SELECT violation_type AS type, COUNT(*) AS count
      FROM violations
      GROUP BY violation_type
      ORDER BY count DESC
      LIMIT 3
    `);
    const [topZoneRows] = await db.pool.query(`
      SELECT COALESCE(a.zone, 'North Zone') AS zone, COUNT(*) AS count
      FROM violations v
      LEFT JOIN admins a ON v.officer_id = a.id
      GROUP BY a.zone
      ORDER BY count DESC
      LIMIT 1
    `);

    return {
      ...(aggRows[0] || {}),
      topViolations: topViolationRows || [],
      topZone: topZoneRows[0]?.zone || 'North Zone',
    };
  }
}

module.exports = AiRepository;
