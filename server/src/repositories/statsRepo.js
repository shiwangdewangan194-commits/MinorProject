const db = require('../config/db');

class StatsRepository {
  static async getDashboardKpis() {
    const [rows] = await db.pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM vehicles WHERE archived_at IS NULL) AS totalVehicles,
        (SELECT COUNT(*) FROM violations) AS totalViolations,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'unpaid') AS pendingDues,
        (SELECT COALESCE(SUM(CASE WHEN status = 'unpaid' THEN 1 ELSE 0 END), 0) FROM challans) AS unpaidCount
    `);
    return rows[0] || {};
  }

  static async getDashboardTrends() {
    const [rows] = await db.pool.query(`
      SELECT
        (SELECT COUNT(*) FROM violations WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS violationsThisWeek,
        (SELECT COUNT(*) FROM violations WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) AS violationsLastWeek,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS revenueThisWeek,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND paid_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) AS revenueLastWeek
    `);
    return rows[0] || {};
  }

  static async getRecentViolations(limit = 5) {
    const [rows] = await db.pool.query(
      `SELECT 
        v.id,
        v.violation_type,
        v.location,
        v.fine_amount,
        v.created_at,
        v.officer_name,
        veh.plate_no,
        veh.owner_name,
        veh.vehicle_type,
        c.id AS challan_id,
        c.challan_no,
        c.status AS challan_status
      FROM violations v
      INNER JOIN vehicles veh ON v.vehicle_id = veh.id
      LEFT JOIN challans c ON c.violation_id = v.id
      ORDER BY v.id DESC
      LIMIT ?`,
      [limit]
    );
    return rows;
  }

  static async getRecentActivity(limit = 5) {
    const [rows] = await db.pool.query(
      `(SELECT 
        'violation_issued' AS event_type,
        v.id AS event_id,
        v.created_at AS timestamp,
        CONCAT('Challan issued for ', veh.plate_no, ' (', v.violation_type, ')') AS description,
        v.fine_amount AS amount,
        v.officer_name AS actor
       FROM violations v
       INNER JOIN vehicles veh ON v.vehicle_id = veh.id
       ORDER BY v.id DESC
       LIMIT ?)
      UNION ALL
      (SELECT 
        'challan_paid' AS event_type,
        c.id AS event_id,
        c.paid_at AS timestamp,
        CONCAT('Payment received for Challan #', c.challan_no) AS description,
        c.total_amount AS amount,
        'Officer / Counter' AS actor
       FROM challans c
       WHERE c.status = 'paid' AND c.paid_at IS NOT NULL
       ORDER BY c.paid_at DESC
       LIMIT ?)
      ORDER BY timestamp DESC
      LIMIT ?`,
      [limit, limit, limit]
    );
    return rows;
  }

  static async getRevenueByStatus(challanWhere, challanParams) {
    const [rows] = await db.pool.query(
      `SELECT 
         status,
         COALESCE(SUM(total_amount), 0) AS total,
         COUNT(*) AS count
       FROM challans c
       ${challanWhere}
       GROUP BY status`,
      challanParams
    );
    return rows;
  }

  static async getViolationsByType(violationWhere, violationParams) {
    const [rows] = await db.pool.query(
      `SELECT 
         violation_type,
         COUNT(*) AS count,
         COALESCE(SUM(fine_amount), 0) AS total_fine
       FROM violations v
       ${violationWhere}
       GROUP BY violation_type
       ORDER BY count DESC`,
      violationParams
    );
    return rows;
  }

  static async getOfficerPerformance({ from, to }) {
    const [rows] = await db.pool.query(
      `SELECT 
         adm.id AS officer_id,
         adm.name AS officer_name,
         adm.badge_no,
         adm.zone,
         COUNT(v.id) AS violations_count,
         COALESCE(SUM(v.fine_amount), 0) AS total_fined,
         COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.total_amount ELSE 0 END), 0) AS revenue_collected
       FROM admins adm
       LEFT JOIN violations v ON v.officer_id = adm.id ${from ? 'AND v.created_at >= ?' : ''} ${to ? 'AND v.created_at <= ?' : ''}
       LEFT JOIN challans c ON c.violation_id = v.id
       WHERE adm.role = 'officer'
       GROUP BY adm.id, adm.name, adm.badge_no, adm.zone
       ORDER BY violations_count DESC`,
      [...(from ? [`${from} 00:00:00`] : []), ...(to ? [`${to} 23:59:59`] : [])]
    );
    return rows;
  }

  static async getDailyTrend(challanWhere, challanParams) {
    const [rows] = await db.pool.query(
      `SELECT 
         DATE(c.issued_at) AS date,
         COALESCE(SUM(CASE WHEN c.status = 'paid' THEN c.total_amount ELSE 0 END), 0) AS revenue,
         COALESCE(SUM(CASE WHEN c.status = 'unpaid' THEN c.total_amount ELSE 0 END), 0) AS pending,
         COUNT(c.id) AS challans_count
       FROM challans c
       ${challanWhere || 'WHERE c.issued_at >= DATE_SUB(NOW(), INTERVAL 14 DAY)'}
       GROUP BY DATE(c.issued_at)
       ORDER BY date ASC`,
      challanParams
    );
    return rows;
  }

  static async getExportChallans(whereSql, params) {
    const [rows] = await db.pool.query(
      `SELECT 
         c.challan_no,
         veh.plate_no,
         veh.owner_name,
         veh.vehicle_type,
         v.violation_type,
         c.total_amount,
         c.status,
         c.issued_at,
         c.paid_at,
         v.officer_name
       FROM challans c
       INNER JOIN vehicles veh ON c.vehicle_id = veh.id
       INNER JOIN violations v ON c.violation_id = v.id
       ${whereSql}
       ORDER BY c.id DESC`,
      params
    );
    return rows;
  }

  static async getExportViolations(whereSql, params) {
    const [rows] = await db.pool.query(
      `SELECT 
         v.id,
         veh.plate_no,
         veh.owner_name,
         veh.vehicle_type,
         v.violation_type,
         v.location,
         v.fine_amount,
         v.officer_name,
         v.created_at
       FROM violations v
       INNER JOIN vehicles veh ON v.vehicle_id = veh.id
       ${whereSql}
       ORDER BY v.id DESC`,
      params
    );
    return rows;
  }

  static async getExportVehicles() {
    const [rows] = await db.pool.query(
      `SELECT 
         id,
         plate_no,
         owner_name,
         owner_phone,
         vehicle_type,
         vehicle_model,
         vehicle_color,
         archived_at,
         created_at
       FROM vehicles
       ORDER BY id DESC`
    );
    return rows;
  }

  static async getNotificationCounts() {
    const [overdueRows] = await db.pool.query(`
      SELECT COUNT(*) AS overdueCount
      FROM challans
      WHERE status = 'unpaid' AND issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
    `);

    const [todayRows] = await db.pool.query(`
      SELECT COUNT(*) AS todayCount
      FROM violations
      WHERE DATE(created_at) = CURDATE()
    `);

    return {
      overdueCount: Number(overdueRows[0]?.overdueCount) || 0,
      todayCount: Number(todayRows[0]?.todayCount) || 0,
    };
  }
}

module.exports = StatsRepository;
