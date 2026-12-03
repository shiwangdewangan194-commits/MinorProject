import { useState, useCallback, useMemo } from 'react';
import { reportsApi } from '../api/reports';
import { useFetch } from '../hooks/useFetch';
import { PageHeader } from '../components/PageHeader';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { ReportKpiRow } from '../components/reports/ReportKpiRow';
import { ReportChartsGrid } from '../components/reports/ReportChartsGrid';
import { Download, Calendar } from 'lucide-react';

function formatDateInput(d) {
  return d.toISOString().split('T')[0];
}

export function Reports() {
  const [preset, setPreset] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [showTable, setShowTable] = useState({
    revenue: false,
    violations: false,
    paid: false,
    officers: false,
  });

  const dateRange = useMemo(() => {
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

  const loadReports = useCallback(
    ({ signal }) => reportsApi.getSummary(dateRange, { signal }),
    [dateRange]
  );

  const { data, loading, error, refetch } = useFetch(loadReports);

  const toggleTable = (key) => {
    setShowTable((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExport = (type) => {
    const url = reportsApi.getExportUrl({ type, ...dateRange });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const revenue = data?.revenue || {
    revenueCollected: 0,
    pendingDues: 0,
    paidCount: 0,
    unpaidCount: 0,
  };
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
      <PageHeader
        title="Executive Analytics & Reports"
        description="Supervisory intelligence, revenue settlement, and road infraction trends"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports' }]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('violations')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-border bg-white dark:bg-surface-card hover:bg-slate-100 dark:hover:bg-slate-800 text-content shadow-xs transition"
            >
              <Download className="w-4 h-4 text-content-muted" />
              Export Violations (CSV)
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

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                  ? 'bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-content-muted hover:text-content'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="flex items-center gap-1.5 font-medium text-content-muted">
              From:
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-surface dark:bg-slate-800 text-content focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
            </label>
            <label className="flex items-center gap-1.5 font-medium text-content-muted">
              To:
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-border bg-surface dark:bg-slate-800 text-content focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={refetch}
              className="px-3 py-1.5 bg-navy-900 text-white rounded-lg font-semibold hover:bg-navy-800 transition"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        </div>
      ) : error ? (
        <ErrorState title="Unable to load report analytics" error={error} onRetry={refetch} />
      ) : (
        <>
          <ReportKpiRow revenue={revenue} collectionRate={collectionRate} />
          <ReportChartsGrid
            showTable={showTable}
            toggleTable={toggleTable}
            revenue={revenue}
            totalRev={totalRev}
            collectionRate={collectionRate}
            violationsByType={violationsByType}
            paidPieData={paidPieData}
            officerPerformance={officerPerformance}
          />
        </>
      )}
    </div>
  );
}

export default Reports;
