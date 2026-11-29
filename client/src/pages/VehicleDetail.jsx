import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { vehiclesApi } from '../api/vehicles';
import { challansApi } from '../api/challans';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Skeleton } from '../components/Skeleton';
import { formatINR, formatDateTime } from '../utils/format';
import toast from 'react-hot-toast';
import {
  Car,
  ArrowLeft,
  Archive,
  RotateCcw,
  Plus,
} from 'lucide-react';

export function VehicleDetail() {
  const { id } = useParams();

  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('violations'); // 'violations' or 'challans'

  // ConfirmDialog
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    action: 'archive',
    title: '',
    message: '',
    loading: false,
    severity: 'warning',
  });

  const fetchVehicleHistory = useCallback(async () => {
    setLoading(true);
    try {
      const data = await vehiclesApi.getHistory(id);
      setHistory(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load vehicle history');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchVehicleHistory();
  }, [fetchVehicleHistory]);

  const handlePayChallan = async (challanId, challanNo) => {
    try {
      await challansApi.pay(challanId);
      toast.success(`Challan #${challanNo} paid successfully!`);
      fetchVehicleHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment processing failed');
    }
  };

  const promptArchiveOrRestore = () => {
    if (!history?.vehicle) return;
    const isArchived = Boolean(history.vehicle.archived_at);

    if (isArchived) {
      setConfirmDialog({
        isOpen: true,
        action: 'restore',
        title: `Restore Vehicle ${history.vehicle.plate_no}`,
        message: 'Restore this vehicle to active enforcement status?',
        loading: false,
        severity: 'default',
        confirmLabel: 'Restore Vehicle',
      });
    } else {
      setConfirmDialog({
        isOpen: true,
        action: 'archive',
        title: `Archive Vehicle ${history.vehicle.plate_no}`,
        message: 'Archiving hides the vehicle from plate search and lists while preserving complete violation records for auditing.',
        loading: false,
        severity: 'warning',
        confirmLabel: 'Archive Vehicle',
      });
    }
  };

  const handleConfirmAction = async () => {
    setConfirmDialog((prev) => ({ ...prev, loading: true }));
    try {
      if (confirmDialog.action === 'archive') {
        await vehiclesApi.archive(id);
        toast.success(`Vehicle ${history.vehicle.plate_no} archived.`);
      } else {
        await vehiclesApi.restore(id);
        toast.success(`Vehicle ${history.vehicle.plate_no} restored.`);
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false, loading: false }));
      fetchVehicleHistory();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-44 w-full" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </div>
    );
  }

  if (!history || !history.vehicle) {
    return (
      <div className="p-8 text-center bg-white dark:bg-surface-card rounded-3xl border border-border">
        <Car className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-content">Vehicle Record Not Found</h3>
        <p className="text-xs text-content-muted mt-1">The requested vehicle record could not be found.</p>
        <Link
          to="/vehicles"
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-navy-900 text-white rounded-xl text-xs font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Vehicles</span>
        </Link>
      </div>
    );
  }

  const v = history.vehicle;
  const t = history.totals;

  return (
    <div className="space-y-6">
      {/* Header and Breadcrumbs */}
      <PageHeader
        title={`Vehicle: ${v.plate_no}`}
        description="Comprehensive enforcement history, recorded violations, and challan dues"
        breadcrumbs={[
          { label: 'Vehicle Registry', to: '/vehicles' },
          { label: v.plate_no },
        ]}
        action={
          <div className="flex items-center gap-2">
            <Link
              to="/violations"
              className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-navy-900 rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Record Infraction</span>
            </Link>
            <button
              type="button"
              onClick={promptArchiveOrRestore}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
                v.archived_at
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {v.archived_at ? <RotateCcw className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
              <span>{v.archived_at ? 'Restore Vehicle' : 'Archive Vehicle'}</span>
            </button>
          </div>
        }
      />

      {/* Vehicle Specification Card */}
      <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider bg-slate-100 dark:bg-slate-800 text-content px-4 py-1.5 rounded-2xl border border-border shadow-xs">
                {v.plate_no}
              </span>
              <StatusBadge
                status={v.archived_at ? 'archived' : 'active'}
                label={v.archived_at ? 'Archived Record' : 'Active Registry'}
              />
            </div>
            <p className="text-sm font-semibold text-content">
              Owner: <strong className="text-amber-600 dark:text-amber-400 font-bold">{v.owner_name}</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-content-muted block">Vehicle Type</span>
              <span className="font-bold text-content text-sm">{v.vehicle_type}</span>
            </div>
            <div>
              <span className="text-content-muted block">Model & Color</span>
              <span className="font-bold text-content text-sm">
                {v.vehicle_model || 'Standard'} {v.vehicle_color ? `(${v.vehicle_color})` : ''}
              </span>
            </div>
            <div>
              <span className="text-content-muted block">Owner Phone</span>
              <span className="font-mono font-bold text-content text-sm">{v.owner_phone}</span>
            </div>
            <div>
              <span className="text-content-muted block">Registered On</span>
              <span className="font-bold text-content text-sm">
                {new Date(v.created_at).toLocaleDateString('en-IN')}
              </span>
            </div>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-6">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-border">
            <span className="text-xs text-content-muted font-medium">Total Violations</span>
            <div className="text-2xl font-bold text-content mt-1 tabular-nums">{t.totalViolations}</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-border">
            <span className="text-xs text-content-muted font-medium">Total Penalties</span>
            <div className="text-2xl font-bold text-content mt-1 tabular-nums">{formatINR(t.totalFines)}</div>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50">
            <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Paid Dues</span>
            <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-300 mt-1 tabular-nums">
              {formatINR(t.paidAmount)}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50">
            <span className="text-xs text-rose-700 dark:text-rose-400 font-medium">Pending Dues</span>
            <div className="text-2xl font-bold text-rose-600 dark:text-rose-300 mt-1 tabular-nums">
              {formatINR(t.pendingAmount)}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Violations & Challans */}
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
            Recorded Violations ({history.violations.length})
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
            Challan Receipts ({history.challans.length})
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === 'violations' ? (
            history.violations.length === 0 ? (
              <div className="py-8 text-center text-xs text-content-muted">
                No recorded violations for this vehicle. Clean driving history!
              </div>
            ) : (
              <div className="divide-y divide-border">
                {history.violations.map((vio) => (
                  <div key={vio.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-bold text-sm text-content">{vio.violation_type}</div>
                      <div className="text-content-muted mt-0.5">
                        {vio.location} • By {vio.officer_name} • {formatDateTime(vio.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-sm text-content">
                        {formatINR(vio.fine_amount)}
                      </span>
                      {vio.challan_status && (
                        <StatusBadge status={vio.challan_status} />
                      )}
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
          ) : history.challans.length === 0 ? (
            <div className="py-8 text-center text-xs text-content-muted">
              No challans issued for this vehicle.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {history.challans.map((chl) => (
                <div key={chl.id} className="py-3.5 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-mono font-bold text-sm text-content">#{chl.challan_no}</div>
                    <div className="text-content-muted mt-0.5">
                      Issued: {formatDateTime(chl.issued_at)}
                      {chl.paid_at && ` • Paid: ${formatDateTime(chl.paid_at)}`}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-sm text-content">
                      {formatINR(chl.total_amount)}
                    </span>
                    <StatusBadge status={chl.status} />
                    {chl.status === 'unpaid' && (
                      <button
                        type="button"
                        onClick={() => handlePayChallan(chl.id, chl.challan_no)}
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

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmAction}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        loading={confirmDialog.loading}
        severity={confirmDialog.severity}
      />
    </div>
  );
}
