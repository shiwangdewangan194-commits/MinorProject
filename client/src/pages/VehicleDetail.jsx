import { useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { vehiclesApi } from '../api/vehicles';
import { challansApi } from '../api/challans';
import { getApiErrorMessage } from '../api/http';
import { useFetch } from '../hooks/useFetch';
import { PageHeader } from '../components/PageHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { VehicleSummaryCard } from '../components/vehicles/VehicleSummaryCard';
import { VehicleHistoryTabs } from '../components/vehicles/VehicleHistoryTabs';
import { VehicleRiskCard } from '../components/ai/VehicleRiskCard';
import toast from 'react-hot-toast';
import { Car, Archive, RotateCcw, Plus } from 'lucide-react';

export function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('violations');

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    action: 'archive',
    title: '',
    message: '',
    loading: false,
    severity: 'warning',
    confirmLabel: 'Confirm',
  });

  const loadHistory = useCallback(({ signal }) => vehiclesApi.getHistory(id, { signal }), [id]);
  const { data: history, loading, error, refetch } = useFetch(loadHistory);

  const handlePayChallan = async (challanId, challanNo) => {
    try {
      await challansApi.pay(challanId);
      toast.success(`Challan #${challanNo} paid successfully!`);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Payment processing failed'));
    }
  };

  const promptArchiveOrRestore = () => {
    if (!history?.vehicle) return;
    const isArchived = Boolean(history.vehicle.archived_at);

    setConfirmDialog({
      isOpen: true,
      action: isArchived ? 'restore' : 'archive',
      title: `${isArchived ? 'Restore' : 'Archive'} Vehicle ${history.vehicle.plate_no}`,
      message: isArchived
        ? 'Restore this vehicle to active enforcement status?'
        : 'Archiving hides the vehicle from plate search and lists while preserving complete violation records for auditing.',
      loading: false,
      severity: isArchived ? 'default' : 'warning',
      confirmLabel: isArchived ? 'Restore Vehicle' : 'Archive Vehicle',
    });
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
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed'));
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

  if (error && error.status !== 404) {
    return <ErrorState title="Unable to load vehicle details" error={error} onRetry={refetch} />;
  }

  if (!history?.vehicle || error?.status === 404) {
    return (
      <EmptyState
        icon={Car}
        title="Vehicle Record Not Found"
        description="The requested vehicle record could not be found."
        actionLabel="Back to Vehicles"
        onAction={() => navigate('/vehicles')}
      />
    );
  }

  const v = history.vehicle;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Vehicle: ${v.plate_no}`}
        description="Comprehensive enforcement history, recorded violations, and challan dues"
        breadcrumbs={[{ label: 'Vehicle Registry', to: '/vehicles' }, { label: v.plate_no }]}
        action={
          <div className="flex flex-wrap items-center gap-2">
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

      <VehicleSummaryCard vehicle={v} totals={history.totals} />

      <VehicleRiskCard vehicleId={v.id} plateNo={v.plate_no} />

      <VehicleHistoryTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        violations={history.violations}
        challans={history.challans}
        onPayChallan={handlePayChallan}
      />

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
