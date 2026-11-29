const { pool } = require('../config/db');

function escapeCsvField(val) {
  if (val === null || val === undefined) {
    return '""';
  }
  let str = String(val).trim();
  // Prevent CSV Formula Injection: prefix cells starting with =, +, -, @ with a single quote
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  // Escape inner double quotes
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

class StatsService {
  /**
   * Get Dashboard Statistics with COALESCE guarantees and weekly trends
   */
  static async getDashboardStats() {
    // 1. KPI Aggregates
    const [kpiRows] = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM vehicles WHERE archived_at IS NULL) AS totalVehicles,
        (SELECT COUNT(*) FROM violations) AS totalViolations,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'unpaid') AS pendingDues,
        (SELECT COALESCE(SUM(CASE WHEN status = 'unpaid' THEN 1 ELSE 0 END), 0) FROM challans) AS unpaidCount
    `);

    const stats = kpiRows[0] || {};

    // 2. Trend comparisons: Last 7 days vs previous 7 days
    const [trendRows] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM violations WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS violationsThisWeek,
        (SELECT COUNT(*) FROM violations WHERE created_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) AS violationsLastWeek,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS revenueThisWeek,
        (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND paid_at < DATE_SUB(NOW(), INTERVAL 7 DAY)) AS revenueLastWeek
    `);
    const trend = trendRows[0] || {};

    // 3. Recent 5 Violations
    const [recentViolations] = await pool.query(`
      SELECT 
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
      LIMIT 5
    `);

    // 4. Activity Feed
    const [activityRows] = await pool.query(`
      (SELECT 
        'violation_issued' AS event_type,
        v.id AS event_id,
        v.created_at AS timestamp,
        CONCAT('Challan issued for ', veh.plate_no, ' (', v.violation_type, ')') AS description,
        v.fine_amount AS amount,
        v.officer_name AS actor
       FROM violations v
       INNER JOIN vehicles veh ON v.vehicle_id = veh.id
       ORDER BY v.id DESC
       LIMIT 5)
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
       LIMIT 5)
      ORDER BY timestamp DESC
      LIMIT 5
    `);

    return {
      totalVehicles: Number(stats.totalVehicles) || 0,
      totalViolations: Number(stats.totalViolations) || 0,
      revenueCollected: Number(stats.revenueCollected) || 0,
      pendingDues: Number(stats.pendingDues) || 0,
      unpaidCount: Number(stats.unpaidCount) || 0,
      trend: {
        violationsThisWeek: Number(trend.violationsThisWeek) || 0,
        violationsLastWeek: Number(trend.violationsLastWeek) || 0,
        revenueThisWeek: Number(trend.revenueThisWeek) || 0,
        revenueLastWeek: Number(trend.revenueLastWeek) || 0,
      },
      recentViolations,
      activity: activityRows,
    };
  }

  /**
   * Reports Summary for Admin with optional date range filter
   */
  static async getReportsSummary({ from = null, to = null } = {}) {
    const challanDateConditions = [];
    const challanParams = [];

    const violationDateConditions = [];
    const violationParams = [];

    if (from) {
      challanDateConditions.push('c.issued_at >= ?');
      challanParams.push(`${from} 00:00:00`);

      violationDateConditions.push('v.created_at >= ?');
      violationParams.push(`${from} 00:00:00`);
    }

    if (to) {
      challanDateConditions.push('c.issued_at <= ?');
      challanParams.push(`${to} 23:59:59`);

      violationDateConditions.push('v.created_at <= ?');
      violationParams.push(`${to} 23:59:59`);
    }

    const challanWhere = challanDateConditions.length > 0 ? `WHERE ${challanDateConditions.join(' AND ')}` : '';
    const violationWhere = violationDateConditions.length > 0 ? `WHERE ${violationDateConditions.join(' AND ')}` : '';

    // 1. Revenue by status
    const [revenueRows] = await pool.query(
      `SELECT 
         status,
         COALESCE(SUM(total_amount), 0) AS total,
         COUNT(*) AS count
       FROM challans c
       ${challanWhere}
       GROUP BY status`,
      challanParams
    );

    let revenueCollected = 0;
    let pendingDues = 0;
    let paidCount = 0;
    let unpaidCount = 0;

    for (const r of revenueRows) {
      if (r.status === 'paid') {
        revenueCollected = Number(r.total) || 0;
        paidCount = Number(r.count) || 0;
      } else if (r.status === 'unpaid') {
        pendingDues = Number(r.total) || 0;
        unpaidCount = Number(r.count) || 0;
      }
    }

    // 2. Violations distribution by type
    const [violationTypeRows] = await pool.query(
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

    // 3. Officer performance
    const [officerRows] = await pool.query(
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

    // 4. Daily revenue and violations trend (last 14 days or filtered period)
    const [dailyTrend] = await pool.query(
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

    return {
      revenue: {
        revenueCollected,
        pendingDues,
        paidCount,
        unpaidCount,
        totalChallans: paidCount + unpaidCount,
      },
      violationsByType: violationTypeRows.map((r) => ({
        type: r.violation_type,
        count: Number(r.count) || 0,
        totalFine: Number(r.total_fine) || 0,
      })),
      officerPerformance: officerRows.map((r) => ({
        officerId: r.officer_id,
        name: r.officer_name,
        badgeNo: r.badge_no || 'N/A',
        zone: r.zone || 'General',
        violationsCount: Number(r.violations_count) || 0,
        totalFined: Number(r.total_fined) || 0,
        revenueCollected: Number(r.revenue_collected) || 0,
      })),
      dailyTrend: dailyTrend.map((d) => ({
        date: d.date,
        revenue: Number(d.revenue) || 0,
        pending: Number(d.pending) || 0,
        challansCount: Number(d.challans_count) || 0,
      })),
    };
  }

  /**
   * Export reports data as safe CSV string with UTF-8 BOM
   */
  static async exportCsv({ type = 'challans', from = null, to = null }) {
    let headers = [];
    let rows = [];

    const fromDate = from ? `${from} 00:00:00` : null;
    const toDate = to ? `${to} 23:59:59` : null;

    if (type === 'challans') {
      headers = [
        'Challan No',
        'Plate No',
        'Owner Name',
        'Vehicle Type',
        'Violation Type',
        'Amount (INR)',
        'Status',
        'Issued At',
        'Paid At',
        'Officer Name',
      ];

      const whereConditions = [];
      const params = [];
      if (fromDate) {
        whereConditions.push('c.issued_at >= ?');
        params.push(fromDate);
      }
      if (toDate) {
        whereConditions.push('c.issued_at <= ?');
        params.push(toDate);
      }
      const whereSql = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const [data] = await pool.query(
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

      rows = data.map((d) => [
        d.challan_no,
        d.plate_no,
        d.owner_name,
        d.vehicle_type,
        d.violation_type,
        d.total_amount,
        d.status.toUpperCase(),
        d.issued_at ? new Date(d.issued_at).toLocaleString('en-IN') : '',
        d.paid_at ? new Date(d.paid_at).toLocaleString('en-IN') : 'N/A',
        d.officer_name,
      ]);
    } else if (type === 'violations') {
      headers = [
        'Violation ID',
        'Plate No',
        'Owner Name',
        'Vehicle Type',
        'Violation Type',
        'Location',
        'Fine Amount (INR)',
        'Officer Name',
        'Date & Time',
      ];

      const whereConditions = [];
      const params = [];
      if (fromDate) {
        whereConditions.push('v.created_at >= ?');
        params.push(fromDate);
      }
      if (toDate) {
        whereConditions.push('v.created_at <= ?');
        params.push(toDate);
      }
      const whereSql = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      const [data] = await pool.query(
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

      rows = data.map((d) => [
        d.id,
        d.plate_no,
        d.owner_name,
        d.vehicle_type,
        d.violation_type,
        d.location,
        d.fine_amount,
        d.officer_name,
        d.created_at ? new Date(d.created_at).toLocaleString('en-IN') : '',
      ]);
    } else if (type === 'vehicles') {
      headers = [
        'Vehicle ID',
        'Plate No',
        'Owner Name',
        'Phone',
        'Type',
        'Model',
        'Color',
        'Status',
        'Registered Date',
      ];

      const [data] = await pool.query(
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

      rows = data.map((d) => [
        d.id,
        d.plate_no,
        d.owner_name,
        d.owner_phone,
        d.vehicle_type,
        d.vehicle_model || '',
        d.vehicle_color || '',
        d.archived_at ? 'ARCHIVED' : 'ACTIVE',
        d.created_at ? new Date(d.created_at).toLocaleString('en-IN') : '',
      ]);
    } else {
      const err = new Error('Invalid export type. Allowed types: challans, violations, vehicles.');
      err.status = 400;
      err.code = 'INVALID_TYPE';
      throw err;
    }

    // Convert to CSV with UTF-8 BOM
    const headerLine = headers.map(escapeCsvField).join(',');
    const bodyLines = rows.map((r) => r.map(escapeCsvField).join(','));
    const csvContent = '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');

    return csvContent;
  }

  /**
   * System notification counts: overdue unpaid challans (>30 days) and today's violations
   */
  static async getNotificationCounts() {
    const [overdueRows] = await pool.query(`
      SELECT COUNT(*) AS overdueCount
      FROM challans
      WHERE status = 'unpaid' AND issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY)
    `);

    const [todayRows] = await pool.query(`
      SELECT COUNT(*) AS todayCount
      FROM violations
      WHERE DATE(created_at) = CURDATE()
    `);

    const overdueCount = Number(overdueRows[0]?.overdueCount) || 0;
    const todayCount = Number(todayRows[0]?.todayCount) || 0;

    return {
      overdueChallans: overdueCount,
      todayViolations: todayCount,
      totalAlerts: overdueCount + (todayCount > 0 ? 1 : 0),
    };
  }
}

module.exports = StatsService;
