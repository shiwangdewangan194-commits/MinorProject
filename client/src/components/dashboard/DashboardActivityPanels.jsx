import { Link } from 'react-router-dom';
import { StatusBadge } from '../StatusBadge';
import { formatINR, formatRelativeTime } from '../../utils/format';
import { ArrowRight, Activity, FileCheck } from 'lucide-react';

export function DashboardActivityPanels({ recentViolations = [], activity = [], onQuickPay }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white dark:bg-surface-card rounded-3xl border border-border p-5 sm:p-6 shadow-sm flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between pb-4 border-b border-border gap-2">
          <div>
            <h3 className="text-base font-bold text-content">Recent Enforcement Violations</h3>
            <p className="text-xs text-content-muted mt-0.5">
              Latest recorded infractions across municipal zones
            </p>
          </div>
          <Link
            to="/violations"
            className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1 shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-border">
          {recentViolations.length > 0 ? (
            recentViolations.map((v) => (
              <div
                key={v.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-content bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-border">
                      {v.plate_no}
                    </span>
                    <span className="font-semibold text-content truncate">{v.violation_type}</span>
                  </div>
                  <p className="text-content-muted text-[11px] truncate">
                    {v.location} • By {v.officer_name}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-semibold text-content font-mono text-sm">
                    {formatINR(v.fine_amount)}
                  </span>
                  <StatusBadge status={v.challan_status} />
                  {v.challan_status === 'unpaid' && (
                    <button
                      type="button"
                      onClick={() => onQuickPay(v.challan_id, v.challan_no)}
                      className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-bold text-[11px] transition shadow-xs"
                    >
                      Pay Now
                    </button>
                  )}
                  <Link
                    to={`/challans/${v.challan_id}`}
                    className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                    title="View Receipt"
                    aria-label={`View receipt ${v.challan_no}`}
                  >
                    <FileCheck className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-content-muted">
              No recent violations recorded.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-5 sm:p-6 shadow-sm flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-500" />
            <h3 className="text-base font-bold text-content">Activity Stream</h3>
          </div>
          <span className="text-[11px] text-content-muted font-medium">Live Feed</span>
        </div>

        <div className="space-y-4 pt-4 flex-1">
          {activity.length > 0 ? (
            activity.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 text-xs">
                <div
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    item.event_type === 'challan_paid' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-content leading-tight">{item.description}</p>
                  <div className="flex items-center gap-2 text-[11px] text-content-muted mt-0.5">
                    <span>{formatINR(item.amount)}</span>
                    <span>•</span>
                    <span>{formatRelativeTime(item.timestamp)}</span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-content-muted">
              No recent system activity recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
