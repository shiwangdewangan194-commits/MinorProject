import { RevenueBar } from '../charts/RevenueBar';
import { ViolationDonut } from '../charts/ViolationDonut';
import { PaidPie } from '../charts/PaidPie';
import { OfficerBar } from '../charts/OfficerBar';
import { formatINR } from '../../utils/format';
import {
  IndianRupee,
  PieChart as PieIcon,
  Table as TableIcon,
  BarChart2,
  ShieldCheck,
} from 'lucide-react';

export function ReportChartsGrid({
  showTable,
  toggleTable,
  revenue,
  totalRev,
  collectionRate,
  violationsByType,
  paidPieData,
  officerPerformance,
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div
        className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs p-5 sm:p-6 space-y-4 min-w-0"
        aria-label="Revenue collections vs pending dues chart"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-content flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              Revenue Collections vs Pending
            </h2>
            <p className="text-xs text-content-muted">Monetary fine settlement status in rupees</p>
          </div>
          <button
            type="button"
            onClick={() => toggleTable('revenue')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted hover:text-content px-2.5 py-1 rounded-lg border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Toggle revenue data table"
          >
            {showTable.revenue ? (
              <BarChart2 className="w-3.5 h-3.5" />
            ) : (
              <TableIcon className="w-3.5 h-3.5" />
            )}
            {showTable.revenue ? 'View Chart' : 'View Table'}
          </button>
        </div>

        {showTable.revenue ? (
          <div className="h-64 overflow-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted font-semibold">
                <tr>
                  <th className="p-2.5">Category</th>
                  <th className="p-2.5 text-right">Amount (₹)</th>
                  <th className="p-2.5 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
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
                <tr className="font-bold bg-surface-muted dark:bg-slate-900/60">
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

      <div
        className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs p-5 sm:p-6 space-y-4 min-w-0"
        aria-label="Violations distribution by category chart"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-content flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-amber-500" />
              Infractions by Category
            </h2>
            <p className="text-xs text-content-muted">
              Distribution of offenses booked across zones
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleTable('violations')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted hover:text-content px-2.5 py-1 rounded-lg border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Toggle violations data table"
          >
            {showTable.violations ? (
              <BarChart2 className="w-3.5 h-3.5" />
            ) : (
              <TableIcon className="w-3.5 h-3.5" />
            )}
            {showTable.violations ? 'View Chart' : 'View Table'}
          </button>
        </div>

        {showTable.violations ? (
          <div className="h-64 overflow-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted font-semibold">
                <tr>
                  <th className="p-2.5">Violation Type</th>
                  <th className="p-2.5 text-right">Incidents</th>
                  <th className="p-2.5 text-right">Fines Sum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {violationsByType.map((v) => (
                  <tr key={v.type}>
                    <td className="p-2.5 font-medium">{v.type.replace(/_/g, ' ')}</td>
                    <td className="p-2.5 text-right font-mono font-semibold">{v.count}</td>
                    <td className="p-2.5 text-right font-mono text-content-muted">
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

      <div
        className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs p-5 sm:p-6 space-y-4 min-w-0"
        aria-label="Challan settlement status chart"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-content flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-sky-500" />
              Settlement Ratio
            </h2>
            <p className="text-xs text-content-muted">Paid citations vs active outstanding dues</p>
          </div>
          <button
            type="button"
            onClick={() => toggleTable('paid')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted hover:text-content px-2.5 py-1 rounded-lg border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Toggle settlement data table"
          >
            {showTable.paid ? (
              <BarChart2 className="w-3.5 h-3.5" />
            ) : (
              <TableIcon className="w-3.5 h-3.5" />
            )}
            {showTable.paid ? 'View Chart' : 'View Table'}
          </button>
        </div>

        {showTable.paid ? (
          <div className="h-64 overflow-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted font-semibold">
                <tr>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5 text-right">Count</th>
                  <th className="p-2.5 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <tr>
                  <td className="p-2.5 font-medium text-emerald-600">Paid Citations</td>
                  <td className="p-2.5 text-right font-mono font-semibold">
                    {revenue.paidCount || 0}
                  </td>
                  <td className="p-2.5 text-right font-medium">
                    {revenue.paidCount + revenue.unpaidCount > 0
                      ? `${Math.round((revenue.paidCount / (revenue.paidCount + revenue.unpaidCount)) * 100)}%`
                      : '0%'}
                  </td>
                </tr>
                <tr>
                  <td className="p-2.5 font-medium text-rose-600">Unpaid / Outstanding</td>
                  <td className="p-2.5 text-right font-mono font-semibold">
                    {revenue.unpaidCount || 0}
                  </td>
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

      <div
        className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs p-5 sm:p-6 space-y-4 min-w-0"
        aria-label="Top officer citations and revenue collected chart"
      >
        <div className="flex items-center justify-between border-b border-border pb-3 gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-content flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Officer Enforcement Leaderboard
            </h2>
            <p className="text-xs text-content-muted">
              Top citations and revenue recovery by officer
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleTable('officers')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-muted hover:text-content px-2.5 py-1 rounded-lg border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Toggle officer leaderboard data table"
          >
            {showTable.officers ? (
              <BarChart2 className="w-3.5 h-3.5" />
            ) : (
              <TableIcon className="w-3.5 h-3.5" />
            )}
            {showTable.officers ? 'View Chart' : 'View Table'}
          </button>
        </div>

        {showTable.officers ? (
          <div className="h-64 overflow-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted font-semibold">
                <tr>
                  <th className="p-2.5">Officer</th>
                  <th className="p-2.5">Zone</th>
                  <th className="p-2.5 text-right">Citations</th>
                  <th className="p-2.5 text-right">Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {officerPerformance.map((o) => (
                  <tr key={o.officerId}>
                    <td className="p-2.5 font-medium">{o.name}</td>
                    <td className="p-2.5 text-content-muted">{o.zone}</td>
                    <td className="p-2.5 text-right font-mono font-semibold">
                      {o.violationsCount}
                    </td>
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
  );
}
