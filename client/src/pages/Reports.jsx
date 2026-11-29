import { useState, useEffect, useCallback } from 'react';
import { reportsApi } from '../api/reports';
import { RevenueBar } from '../components/charts/RevenueBar';
import { ViolationDonut } from '../components/charts/ViolationDonut';
import { PaidPie } from '../components/charts/PaidPie';
import { OfficerBar } from '../components/charts/OfficerBar';
import { PageHeader } from '../components/PageHeader';
import { Skeleton } from '../components/Skeleton';
import { formatINR } from '../utils/format';
import toast from 'react-hot-toast';
import {
  IndianRupee,
  PieChart as PieIcon,
  Download,
  Calendar,
  Table as TableIcon,
  BarChart2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

function formatDateInput(d) {
  return d.toISOString().split('T')[0];
}

export function Reports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [preset, setPreset] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Table fallback toggles for accessible data table views
  const [showTable, setShowTable] = useState({
    revenue: false,
    violations: false,
    paid: false,
    officers: false,
  });

  const getEffectiveDates = useCallback(() => {
    const today = new Date();
    const to = formatDateInput(today);
    if (preset === '7d') {
      const fromD = new Date();
      fromD.setDate(today.getDate() - 7);
      return { from: formatDateInput(fromD), to };
    }
    if (preset === '30d') {
      const fromD = new Date();
      fromD.setDate(today.getDate() - 30);
      return { from: formatDateInput(fromD), to };
    }
    if (preset === 'year') {
      return { from: `${today.getFullYear()}-01-01`, to };
    }
    if (preset === 'custom') {
      return { from: customFrom || null, to: customTo || null };
    }
    return { from: null, to: null };
  }, [preset, customFrom, customTo]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    const { from, to } = getEffectiveDates();
    try {
      const res = await reportsApi.getSummary({ from, to });
      setData(res);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load report analytics');
    } finally {
      setLoading(false);
    }
  }, [getEffectiveDates]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const toggleTable = (key) => {
    setShowTable((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExport = (type) => {
    const { from, to } = getEffectiveDates();
    const url = reportsApi.getExportUrl({ type, from, to });
    window.open(url, '_blank');
  };

  const revenue = data?.revenue || { revenueCollected: 0, pendingDues: 0, paidCount: 0, unpaidCount: 0 };
  const totalRev = (revenue.revenueCollected || 0) + (revenue.pendingDues || 0);
  const collectionRate = totalRev > 0 ? Math.round((revenue.revenueCollected / totalRev) * 100) : 0;
  const violationsByType = data?.violationsByType || [];
  const paidPieData = [
    { name: 'Paid', count: revenue.paidCount || 0 },
    { name: 'Unpaid', count: revenue.unpaidCount || 0 },
  ];
  const officerPerformance = data?.officerPerformance || [];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <PageHeader
        title="Executive Analytics & Reports"
        subtitle="Supervisory intelligence, revenue settlement, and road infraction trends"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Reports' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('summary')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border-subtle bg-surface hover:bg-surface-subtle text-content-primary shadow-xs transition"
            >
              <Download className="w-4 h-4 text-content-secondary" />
              Export Summary (CSV)
            </button>
            <button
              type="button"
              onClick={() => handleExport('challans')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-400 hover:bg-amber-500 text-navy-900 shadow-xs transition"
            >
              <Download className="w-4 h-4" />
              Export Challans (CSV)
            </button>
          </div>
        }
      />

      {/* Date-Range Filter Presets */}
      <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-content-muted flex items-center gap-1.5 mr-2">
            <Calendar className="w-4 h-4 text-amber-500" />
            Period:
          </span>
          {[
            { id: '7d', label: 'Last 7 Days' },
            { id: '30d', label: 'Last 30 Days' },
            { id: 'year', label: 'This Year' },
            { id: 'custom', label: 'Custom Range' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPreset(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                preset === tab.id
                  ? 'bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-950 shadow-xs'
                  : 'bg-surface-subtle text-content-secondary hover:text-content-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 font-medium text-content-secondary">
              From:
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface text-content-primary focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </label>
            <label className="flex items-center gap-1.5 font-medium text-content-secondary">
              To:
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface text-content-primary focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </label>
            <button
              type="button"
              onClick={fetchReports}
              className="px-3 py-1.5 bg-navy-900 text-white rounded-lg font-semibold hover:bg-navy-800 transition"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-2xl border border-border-subtle p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-secondary">Revenue Collected</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-content-primary">
            {formatINR(revenue.revenueCollected || 0)}
          </p>
          <p className="mt-1 text-[11px] text-content-muted flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            {revenue.paidCount || 0} citations settled
          </p>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-secondary">Pending Dues</span>
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-content-primary">
            {formatINR(revenue.pendingDues || 0)}
          </p>
          <p className="mt-1 text-[11px] text-content-muted flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
            {revenue.unpaidCount || 0} citations pending
          </p>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-secondary">Collection Rate</span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
              <PieIcon className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-content-primary">{collectionRate}%</p>
          <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-navy-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, collectionRate)}%` }}
            />
          </div>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-content-secondary">Total Citations</span>
            <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="mt-2 text-xl sm:text-2xl font-bold text-content-primary">
            {(revenue.paidCount || 0) + (revenue.unpaidCount || 0)}
          </p>
          <p className="mt-1 text-[11px] text-content-muted">Total issued in period</p>
        </div>
      </div>

      {/* 2x2 Grid of Visualizations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card 1: Revenue Collected vs Pending */}
        <div
          className="bg-surface rounded-2xl border border-border-subtle shadow-xs p-5 sm:p-6 space-y-4"
          aria-label="Revenue collections vs pending dues chart"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content-primary flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-emerald-600" />
                Revenue Collections vs Pending
              </h2>
              <p className="text-xs text-content-muted">Monetary fine settlement status in rupees</p>
            </div>
            <button
              type="button"
              onClick={() => toggleTable('revenue')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary hover:text-content-primary px-2.5 py-1 rounded-lg border border-border-subtle hover:bg-surface-subtle transition"
              aria-label="Toggle revenue data table"
            >
              {showTable.revenue ? <BarChart2 className="w-3.5 h-3.5" /> : <TableIcon className="w-3.5 h-3.5" />}
              {showTable.revenue ? 'View Chart' : 'View Table'}
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : showTable.revenue ? (
            <div className="h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-subtle text-content-secondary font-semibold">
                  <tr>
                    <th className="p-2.5">Category</th>
                    <th className="p-2.5 text-right">Amount (₹)</th>
                    <th className="p-2.5 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  <tr>
                    <td className="p-2.5 font-medium text-emerald-600">Collected</td>
                    <td className="p-2.5 text-right font-mono font-semibold">
                      {formatINR(revenue.revenueCollected || 0)}
                    </td>
                    <td className="p-2.5 text-right font-medium">{collectionRate}%</td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-rose-600">Pending Dues</td>
                    <td className="p-2.5 text-right font-mono font-semibold">
                      {formatINR(revenue.pendingDues || 0)}
                    </td>
                    <td className="p-2.5 text-right font-medium">{100 - collectionRate}%</td>
                  </tr>
                  <tr className="font-bold bg-surface-subtle">
                    <td className="p-2.5">Total</td>
                    <td className="p-2.5 text-right font-mono">{formatINR(totalRev)}</td>
                    <td className="p-2.5 text-right">100%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <RevenueBar
              data={{
                collected: revenue.revenueCollected || 0,
                pending: revenue.pendingDues || 0,
              }}
            />
          )}
        </div>

        {/* Card 2: Violations by Category */}
        <div
          className="bg-surface rounded-2xl border border-border-subtle shadow-xs p-5 sm:p-6 space-y-4"
          aria-label="Violations distribution by category chart"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content-primary flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-amber-500" />
                Infractions by Category
              </h2>
              <p className="text-xs text-content-muted">Distribution of offenses booked across zones</p>
            </div>
            <button
              type="button"
              onClick={() => toggleTable('violations')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary hover:text-content-primary px-2.5 py-1 rounded-lg border border-border-subtle hover:bg-surface-subtle transition"
              aria-label="Toggle violations data table"
            >
              {showTable.violations ? <BarChart2 className="w-3.5 h-3.5" /> : <TableIcon className="w-3.5 h-3.5" />}
              {showTable.violations ? 'View Chart' : 'View Table'}
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : showTable.violations ? (
            <div className="h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-subtle text-content-secondary font-semibold">
                  <tr>
                    <th className="p-2.5">Violation Type</th>
                    <th className="p-2.5 text-right">Incidents</th>
                    <th className="p-2.5 text-right">Fines Sum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {violationsByType.map((v) => (
                    <tr key={v.type}>
                      <td className="p-2.5 font-medium capitalize">{v.type.replace(/_/g, ' ')}</td>
                      <td className="p-2.5 text-right font-mono font-semibold">{v.count}</td>
                      <td className="p-2.5 text-right font-mono text-content-secondary">
                        {formatINR(v.totalFine || 0)}
                      </td>
                    </tr>
                  ))}
                  {violationsByType.length === 0 && (
                    <tr>
                      <td colSpan="3" className="p-4 text-center text-content-muted">
                        No violations recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <ViolationDonut
              data={violationsByType.map((v) => ({
                name: v.type.replace(/_/g, ' ').toUpperCase(),
                count: v.count,
              }))}
            />
          )}
        </div>

        {/* Card 3: Settlement Ratio (Paid vs Unpaid) */}
        <div
          className="bg-surface rounded-2xl border border-border-subtle shadow-xs p-5 sm:p-6 space-y-4"
          aria-label="Challan settlement status chart"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content-primary flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-sky-500" />
                Settlement Ratio
              </h2>
              <p className="text-xs text-content-muted">Paid citations vs active outstanding dues</p>
            </div>
            <button
              type="button"
              onClick={() => toggleTable('paid')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary hover:text-content-primary px-2.5 py-1 rounded-lg border border-border-subtle hover:bg-surface-subtle transition"
              aria-label="Toggle settlement data table"
            >
              {showTable.paid ? <BarChart2 className="w-3.5 h-3.5" /> : <TableIcon className="w-3.5 h-3.5" />}
              {showTable.paid ? 'View Chart' : 'View Table'}
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : showTable.paid ? (
            <div className="h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-subtle text-content-secondary font-semibold">
                  <tr>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5 text-right">Count</th>
                    <th className="p-2.5 text-right">Percentage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  <tr>
                    <td className="p-2.5 font-medium text-emerald-600">Paid Citations</td>
                    <td className="p-2.5 text-right font-mono font-semibold">{revenue.paidCount || 0}</td>
                    <td className="p-2.5 text-right font-medium">
                      {revenue.paidCount + revenue.unpaidCount > 0
                        ? `${Math.round((revenue.paidCount / (revenue.paidCount + revenue.unpaidCount)) * 100)}%`
                        : '0%'}
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2.5 font-medium text-rose-600">Unpaid / Outstanding</td>
                    <td className="p-2.5 text-right font-mono font-semibold">{revenue.unpaidCount || 0}</td>
                    <td className="p-2.5 text-right font-medium">
                      {revenue.paidCount + revenue.unpaidCount > 0
                        ? `${Math.round((revenue.unpaidCount / (revenue.paidCount + revenue.unpaidCount)) * 100)}%`
                        : '0%'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <PaidPie data={paidPieData} />
          )}
        </div>

        {/* Card 4: Top Officer Enforcement */}
        <div
          className="bg-surface rounded-2xl border border-border-subtle shadow-xs p-5 sm:p-6 space-y-4"
          aria-label="Top officer citations and revenue collected chart"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-content-primary flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Officer Enforcement Leaderboard
              </h2>
              <p className="text-xs text-content-muted">Top citations and revenue recovery by officer</p>
            </div>
            <button
              type="button"
              onClick={() => toggleTable('officers')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary hover:text-content-primary px-2.5 py-1 rounded-lg border border-border-subtle hover:bg-surface-subtle transition"
              aria-label="Toggle officer leaderboard data table"
            >
              {showTable.officers ? <BarChart2 className="w-3.5 h-3.5" /> : <TableIcon className="w-3.5 h-3.5" />}
              {showTable.officers ? 'View Chart' : 'View Table'}
            </button>
          </div>

          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : showTable.officers ? (
            <div className="h-64 overflow-y-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-surface-subtle text-content-secondary font-semibold">
                  <tr>
                    <th className="p-2.5">Officer</th>
                    <th className="p-2.5">Zone</th>
                    <th className="p-2.5 text-right">Citations</th>
                    <th className="p-2.5 text-right">Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {officerPerformance.map((o) => (
                    <tr key={o.officerId}>
                      <td className="p-2.5 font-medium">{o.name}</td>
                      <td className="p-2.5 text-content-muted">{o.zone}</td>
                      <td className="p-2.5 text-right font-mono font-semibold">{o.violationsCount}</td>
                      <td className="p-2.5 text-right font-mono text-emerald-600 font-semibold">
                        {formatINR(o.revenueCollected || 0)}
                      </td>
                    </tr>
                  ))}
                  {officerPerformance.length === 0 && (
                    <tr>
                      <td colSpan="4" className="p-4 text-center text-content-muted">
                        No officer records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <OfficerBar
              data={officerPerformance.map((o) => ({
                name: o.name,
                collected: o.revenueCollected || 0,
              }))}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default Reports;
