const StatsRepository = require('../repositories/statsRepo');
const AppError = require('../utils/appError');

function escapeCsvField(val) {
  if (val === null || val === undefined) {
    return '""';
  }
  let str = String(val).trim();
  // Prevent CSV Formula Injection: prefix cells starting with =, +, -, @ with a single quote
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Formats a DB timestamp for CSV output in Asia/Kolkata.
 * The pool runs in UTC with dateStrings enabled, so zone-less 'YYYY-MM-DD HH:mm:ss'
 * strings are UTC and must not be parsed as server-local time.
 */
function formatTimestampIst(value) {
  if (!value) return '';
  let date;
  if (value instanceof Date) {
    date = value;
  } else {
    const raw = String(value).trim();
    const zoneless = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(raw);
    date = new Date(zoneless ? `${raw.replace(' ', 'T')}Z` : raw);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
}

class StatsService {
  /**
   * Get Dashboard Statistics with COALESCE guarantees and weekly trends
   */
  static async getDashboardStats() {
    const [stats, trend, recentViolations, activity] = await Promise.all([
      StatsRepository.getDashboardKpis(),
      StatsRepository.getDashboardTrends(),
      StatsRepository.getRecentViolations(5),
      StatsRepository.getRecentActivity(5),
    ]);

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
      activity,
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

    const challanWhere =
      challanDateConditions.length > 0 ? `WHERE ${challanDateConditions.join(' AND ')}` : '';
    const violationWhere =
      violationDateConditions.length > 0 ? `WHERE ${violationDateConditions.join(' AND ')}` : '';

    const [revenueRows, violationTypeRows, officerRows, dailyTrend] = await Promise.all([
      StatsRepository.getRevenueByStatus(challanWhere, challanParams),
      StatsRepository.getViolationsByType(violationWhere, violationParams),
      StatsRepository.getOfficerPerformance({ from, to }),
      StatsRepository.getDailyTrend(challanWhere, challanParams),
    ]);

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
      const data = await StatsRepository.getExportChallans(whereSql, params);

      rows = data.map((d) => [
        d.challan_no,
        d.plate_no,
        d.owner_name,
        d.vehicle_type,
        d.violation_type,
        d.total_amount,
        d.status.toUpperCase(),
        formatTimestampIst(d.issued_at),
        d.paid_at ? formatTimestampIst(d.paid_at) : 'N/A',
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
      const data = await StatsRepository.getExportViolations(whereSql, params);

      rows = data.map((d) => [
        d.id,
        d.plate_no,
        d.owner_name,
        d.vehicle_type,
        d.violation_type,
        d.location,
        d.fine_amount,
        d.officer_name,
        formatTimestampIst(d.created_at),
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

      const data = await StatsRepository.getExportVehicles();
      rows = data.map((d) => [
        d.id,
        d.plate_no,
        d.owner_name,
        d.owner_phone,
        d.vehicle_type,
        d.vehicle_model || '',
        d.vehicle_color || '',
        d.archived_at ? 'ARCHIVED' : 'ACTIVE',
        formatTimestampIst(d.created_at),
      ]);
    } else {
      throw AppError.badRequest(
        'Invalid export type. Allowed types: challans, violations, vehicles.',
        'INVALID_TYPE'
      );
    }

    const headerLine = headers.map(escapeCsvField).join(',');
    const bodyLines = rows.map((r) => r.map(escapeCsvField).join(','));
    return `\uFEFF${[headerLine, ...bodyLines].join('\r\n')}`;
  }

  /**
   * System notification counts: overdue unpaid challans (>30 days) and today's violations
   */
  static async getNotificationCounts() {
    const { overdueCount, todayCount } = await StatsRepository.getNotificationCounts();
    return {
      overdueChallans: overdueCount,
      todayViolations: todayCount,
      totalAlerts: overdueCount + (todayCount > 0 ? 1 : 0),
    };
  }
}

module.exports = StatsService;
