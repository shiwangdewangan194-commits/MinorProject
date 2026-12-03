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
        (SELECT COUNT(*) FROM violations WHERE DATE(created_at) = CURDATE()) AS todayViolations,
        (SELECT COUNT(*) FROM challans WHERE status = 'paid') AS paidChallans,
        (SELECT COUNT(*) FROM challans WHERE status = 'unpaid') AS unpaidChallans,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND DATE(paid_at) = CURDATE()) AS todayCollection,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'unpaid') AS pendingDues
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

  static async getVehicleRiskSourceData(vehicleId) {
    const [vehRows] = await db.pool.query(
      'SELECT id, plate_no, owner_name, vehicle_type, vehicle_model, archived_at FROM vehicles WHERE id = ?',
      [vehicleId]
    );
    const vehicle = vehRows[0] || null;
    if (!vehicle) return null;

    const [violations] = await db.pool.query(
      'SELECT id, vehicle_id, violation_type, location, fine_amount, created_at FROM violations WHERE vehicle_id = ? ORDER BY created_at DESC',
      [vehicleId]
    );
    const [challans] = await db.pool.query(
      'SELECT id, challan_no, violation_id, total_amount, status, issued_at, paid_at FROM challans WHERE vehicle_id = ? ORDER BY issued_at DESC',
      [vehicleId]
    );
    return { vehicle, violations, challans };
  }

  static async getChatContextSnapshot({ plateHint = null } = {}) {
    const [kpiRows] = await db.pool.query(`
      SELECT
        (SELECT COUNT(*) FROM vehicles WHERE archived_at IS NULL) AS totalVehicles,
        (SELECT COUNT(*) FROM violations) AS totalViolations,
        (SELECT COUNT(*) FROM violations WHERE DATE(created_at) = CURDATE()) AS todayViolations,
        (SELECT COUNT(*) FROM challans WHERE status = 'paid') AS paidChallans,
        (SELECT COUNT(*) FROM challans WHERE status = 'unpaid') AS unpaidChallans,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND DATE(paid_at) = CURDATE()) AS todayCollection,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'unpaid') AS pendingDues
    `);

    const [unpaidRows] = await db.pool.query(`
      SELECT c.id, c.challan_no, c.total_amount, c.status, c.issued_at,
             veh.plate_no, v.violation_type, v.location
      FROM challans c
      INNER JOIN vehicles veh ON c.vehicle_id = veh.id
      INNER JOIN violations v ON c.violation_id = v.id
      WHERE c.status = 'unpaid'
      ORDER BY c.issued_at DESC
      LIMIT 5
    `);

    const [recentRows] = await db.pool.query(`
      SELECT v.id, v.violation_type, v.location, v.fine_amount, v.created_at, veh.plate_no
      FROM violations v
      INNER JOIN vehicles veh ON v.vehicle_id = veh.id
      ORDER BY v.created_at DESC
      LIMIT 5
    `);

    const [topViolationRows] = await db.pool.query(`
      SELECT violation_type AS type, COUNT(*) AS count, COALESCE(SUM(fine_amount), 0) AS totalFine
      FROM violations
      GROUP BY violation_type
      ORDER BY count DESC
      LIMIT 5
    `);

    const [repeatedVehicleRows] = await db.pool.query(`
      SELECT veh.id, veh.plate_no, veh.vehicle_type, veh.owner_name,
             COUNT(v.id) AS violationCount,
             SUM(CASE WHEN c.status = 'unpaid' THEN 1 ELSE 0 END) AS unpaidCount,
             COALESCE(SUM(CASE WHEN c.status = 'unpaid' THEN c.total_amount ELSE 0 END), 0) AS unpaidAmount
      FROM vehicles veh
      INNER JOIN violations v ON v.vehicle_id = veh.id
      LEFT JOIN challans c ON c.violation_id = v.id
      WHERE veh.archived_at IS NULL
      GROUP BY veh.id, veh.plate_no, veh.vehicle_type, veh.owner_name
      HAVING violationCount >= 2
      ORDER BY violationCount DESC, unpaidAmount DESC
      LIMIT 5
    `);

    const [unpaidZoneRows] = await db.pool.query(`
      SELECT COALESCE(a.zone, 'Unknown') AS zone,
             COUNT(c.id) AS totalChallans,
             SUM(CASE WHEN c.status = 'unpaid' THEN 1 ELSE 0 END) AS unpaidCount,
             COALESCE(SUM(CASE WHEN c.status = 'unpaid' THEN c.total_amount ELSE 0 END), 0) AS unpaidAmount
      FROM challans c
      INNER JOIN violations v ON c.violation_id = v.id
      LEFT JOIN admins a ON v.officer_id = a.id
      GROUP BY a.zone
      ORDER BY unpaidCount DESC, unpaidAmount DESC
      LIMIT 5
    `);

    let matchedVehicle = null;
    if (plateHint) {
      const [vehRows] = await db.pool.query(
        'SELECT id, plate_no, owner_name, vehicle_type, vehicle_model, vehicle_color, archived_at FROM vehicles WHERE plate_no = ? LIMIT 1',
        [plateHint]
      );
      if (vehRows[0]) {
        const riskSource = await this.getVehicleRiskSourceData(vehRows[0].id);
        matchedVehicle = riskSource;
      }
    }

    return {
      kpis: kpiRows[0] || {},
      unpaidChallans: unpaidRows || [],
      recentViolations: recentRows || [],
      topViolations: topViolationRows || [],
      repeatedVehicles: repeatedVehicleRows || [],
      unpaidZones: unpaidZoneRows || [],
      matchedVehicle,
    };
  }
}

module.exports = AiRepository;
