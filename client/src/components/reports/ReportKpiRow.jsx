import { formatINR } from '../../utils/format';
import {
  IndianRupee,
  Clock,
  PieChart as PieIcon,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export function ReportKpiRow({ revenue, collectionRate }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-content-muted">Revenue Collected</span>
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
            <IndianRupee className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-content">
          {formatINR(revenue.revenueCollected || 0)}
        </p>
        <p className="mt-1 text-[11px] text-content-muted flex items-center gap-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          {revenue.paidCount || 0} citations settled
        </p>
      </div>

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-content-muted">Pending Dues</span>
          <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
            <Clock className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-2 text-xl sm:text-2xl font-bold font-mono text-content">
          {formatINR(revenue.pendingDues || 0)}
        </p>
        <p className="mt-1 text-[11px] text-content-muted flex items-center gap-1">
          <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
          {revenue.unpaidCount || 0} citations pending
        </p>
      </div>

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-content-muted">Collection Rate</span>
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600">
            <PieIcon className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-2 text-xl sm:text-2xl font-bold text-content">{collectionRate}%</p>
        <div className="mt-2 h-1.5 w-full bg-slate-100 dark:bg-navy-950 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, collectionRate)}%` }}
          />
        </div>
      </div>

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-content-muted">Total Citations</span>
          <div className="p-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-600">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
        <p className="mt-2 text-xl sm:text-2xl font-bold text-content">
          {(revenue.paidCount || 0) + (revenue.unpaidCount || 0)}
        </p>
        <p className="mt-1 text-[11px] text-content-muted">Total issued in period</p>
      </div>
    </div>
  );
}
