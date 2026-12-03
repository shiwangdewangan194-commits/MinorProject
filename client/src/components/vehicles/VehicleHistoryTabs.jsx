import { Link } from 'react-router-dom';
import { StatusBadge } from '../StatusBadge';
import { formatINR, formatDateTime } from '../../utils/format';

export function VehicleHistoryTabs({
  activeTab,
  setActiveTab,
  violations = [],
  challans = [],
  onPayChallan,
}) {
  return (
    <div className="bg-white dark:bg-surface-card rounded-3xl border border-border overflow-hidden shadow-sm">
      <div className="flex border-b border-border bg-slate-50/50 dark:bg-slate-900/40 px-4 sm:px-6 pt-3">
        <button
          type="button"
          onClick={() => setActiveTab('violations')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition ${
            activeTab === 'violations'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-content-muted hover:text-content'
          }`}
        >
          Recorded Violations ({violations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('challans')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition ${
            activeTab === 'challans'
              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
              : 'border-transparent text-content-muted hover:text-content'
          }`}
        >
          Challan Receipts ({challans.length})
        </button>
      </div>

      <div className="p-4 sm:p-6">
        {activeTab === 'violations' ? (
          violations.length === 0 ? (
            <div className="py-8 text-center text-xs text-content-muted">
              No recorded violations for this vehicle. Clean driving history!
            </div>
          ) : (
            <div className="divide-y divide-border">
              {violations.map((vio) => (
                <div
                  key={vio.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-xs"
                >
                  <div>
                    <div className="font-bold text-sm text-content">{vio.violation_type}</div>
                    <div className="text-content-muted mt-0.5">
                      {vio.location} • By {vio.officer_name} • {formatDateTime(vio.created_at)}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono font-bold text-sm text-content">
                      {formatINR(vio.fine_amount)}
                    </span>
                    {vio.challan_status && <StatusBadge status={vio.challan_status} />}
                    {vio.challan_id && (
                      <Link
                        to={`/challans/${vio.challan_id}`}
                        className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-content rounded-lg font-semibold"
                      >
                        Challan #{vio.challan_no}
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : challans.length === 0 ? (
          <div className="py-8 text-center text-xs text-content-muted">
            No challans issued for this vehicle.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {challans.map((chl) => (
              <div
                key={chl.id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 text-xs"
              >
                <div>
                  <div className="font-mono font-bold text-sm text-content">#{chl.challan_no}</div>
                  <div className="text-content-muted mt-0.5">
                    Issued: {formatDateTime(chl.issued_at)}
                    {chl.paid_at && ` • Paid: ${formatDateTime(chl.paid_at)}`}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-bold text-sm text-content">
                    {formatINR(chl.total_amount)}
                  </span>
                  <StatusBadge status={chl.status} />
                  {chl.status === 'unpaid' && (
                    <button
                      type="button"
                      onClick={() => onPayChallan(chl.id, chl.challan_no)}
                      className="px-3 py-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg transition"
                    >
                      Pay Now
                    </button>
                  )}
                  <Link
                    to={`/challans/${chl.id}`}
                    className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-content rounded-lg font-semibold"
                  >
                    Print Receipt
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
