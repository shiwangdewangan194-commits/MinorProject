import { StatusBadge } from '../StatusBadge';
import { formatINR } from '../../utils/format';

export function VehicleSummaryCard({ vehicle, totals }) {
  return (
    <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider bg-slate-100 dark:bg-slate-800 text-content px-4 py-1.5 rounded-2xl border border-border shadow-xs">
              {vehicle.plate_no}
            </span>
            <StatusBadge
              status={vehicle.archived_at ? 'archived' : 'active'}
              label={vehicle.archived_at ? 'Archived Record' : 'Active Registry'}
            />
          </div>
          <p className="text-sm font-semibold text-content">
            Owner:{' '}
            <strong className="text-amber-600 dark:text-amber-400 font-bold">
              {vehicle.owner_name}
            </strong>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-content-muted block">Vehicle Type</span>
            <span className="font-bold text-content text-sm">{vehicle.vehicle_type}</span>
          </div>
          <div>
            <span className="text-content-muted block">Model &amp; Color</span>
            <span className="font-bold text-content text-sm">
              {vehicle.vehicle_model || 'Standard'}{' '}
              {vehicle.vehicle_color ? `(${vehicle.vehicle_color})` : ''}
            </span>
          </div>
          <div>
            <span className="text-content-muted block">Owner Phone</span>
            <span className="font-mono font-bold text-content text-sm">{vehicle.owner_phone}</span>
          </div>
          <div>
            <span className="text-content-muted block">Registered On</span>
            <span className="font-bold text-content text-sm">
              {new Date(vehicle.created_at).toLocaleDateString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-border">
          <span className="text-xs text-content-muted font-medium">Total Violations</span>
          <div className="text-2xl font-bold text-content mt-1 tabular-nums">
            {totals.totalViolations}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-border">
          <span className="text-xs text-content-muted font-medium">Total Penalties</span>
          <div className="text-2xl font-bold text-content mt-1 tabular-nums">
            {formatINR(totals.totalFines)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50">
          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            Paid Dues
          </span>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-300 mt-1 tabular-nums">
            {formatINR(totals.paidAmount)}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50">
          <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">Pending Dues</span>
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-300 mt-1 tabular-nums">
            {formatINR(totals.pendingAmount)}
          </div>
        </div>
      </div>
    </div>
  );
}
