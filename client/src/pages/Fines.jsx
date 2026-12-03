import { useState, useCallback, useId } from 'react';
import { finesApi } from '../api/fines';
import { getApiErrorMessage } from '../api/http';
import { useFetch } from '../hooks/useFetch';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { formatINR } from '../utils/format';
import toast from 'react-hot-toast';
import { Edit2, CheckCircle2, AlertOctagon, ShieldAlert } from 'lucide-react';

export function Fines() {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingFine, setEditingFine] = useState(null);
  const [formAmount, setFormAmount] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmStep, setConfirmStep] = useState(false);
  const amountInputId = useId();
  const activeToggleId = useId();

  const loadFines = useCallback(async ({ signal }) => {
    const res = await finesApi.list({ signal });
    return Array.isArray(res) ? res : res?.fines || res?.data || [];
  }, []);

  const { data: finesData, loading, error, refetch } = useFetch(loadFines, { initialData: [] });
  const fines = Array.isArray(finesData) ? finesData : [];

  const getFineType = (fine) => fine?.violation_type || fine?.type || '';
  const getFineActive = (fine) => Boolean(fine?.is_active ?? fine?.isActive);

  const handleOpenEdit = (fine) => {
    setEditingFine(fine);
    setFormAmount(String(fine.amount));
    setFormIsActive(getFineActive(fine));
    setConfirmStep(false);
    setEditModalOpen(true);
  };

  const handleSaveFine = async (e) => {
    e.preventDefault();
    if (!confirmStep) {
      setConfirmStep(true);
      return;
    }

    const amountNum = parseInt(formAmount, 10);
    if (Number.isNaN(amountNum) || amountNum < 1 || amountNum > 100000) {
      toast.error('Fine amount must be between ₹1 and ₹1,00,000');
      return;
    }

    const fineType = getFineType(editingFine);
    setSaving(true);
    try {
      await finesApi.update(fineType, {
        amount: amountNum,
        is_active: formIsActive,
      });
      toast.success(`Fine schedule for "${fineType}" updated.`);
      setEditModalOpen(false);
      setEditingFine(null);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update fine schedule.'));
    } finally {
      setSaving(false);
    }
  };

  const activeCount = fines.filter(getFineActive).length;
  const amounts = fines.map((f) => Number(f.amount) || 0);
  const maxFine = amounts.length ? Math.max(...amounts) : 0;
  const avgFine = amounts.length
    ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length)
    : 0;
  const editingType = getFineType(editingFine);

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title="Fines & Penalties Schedule"
        description="Statutory monetary penalties by violation category with live server enforcement"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Fines Schedule' }]}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-muted">Configured Offenses</span>
          <p className="mt-1 text-2xl font-bold text-content">{fines.length}</p>
          <p className="text-[11px] text-content-muted">Statutory fine types</p>
        </div>

        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-muted">Active Enforcements</span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
          <p className="text-[11px] text-content-muted">Active for citations</p>
        </div>

        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-muted">Highest Statutory Fine</span>
          <p className="mt-1 text-2xl font-bold font-mono text-content">{formatINR(maxFine)}</p>
          <p className="text-[11px] text-content-muted">Maximum tariff</p>
        </div>

        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-muted">Average Tariff</span>
          <p className="mt-1 text-2xl font-bold font-mono text-content">{formatINR(avgFine)}</p>
          <p className="text-[11px] text-content-muted">Mean offense cost</p>
        </div>
      </div>

      {error ? (
        <ErrorState title="Unable to load fines schedule" error={error} onRetry={refetch} />
      ) : (
        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-content">Statutory Violation Tariffs</h2>
              <p className="text-xs text-content-muted">
                Server-enforced fine schedules. Changes are instantly cached and written to the
                audit log.
              </p>
            </div>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-3 py-1 rounded-lg">
              Admin Controlled
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : fines.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No statutory fines configured"
              description="No violation tariffs are currently present in the database."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted uppercase text-[11px] font-bold tracking-wider border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5">Violation Offense</th>
                    <th className="px-5 py-3.5">System Code</th>
                    <th className="px-5 py-3.5 text-right">Statutory Fine</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Last Updated</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {fines.map((fine) => {
                    const fineType = getFineType(fine);
                    const isActive = getFineActive(fine);
                    const updatedAt = fine.updated_at || fine.updatedAt;
                    return (
                      <tr
                        key={fine.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="px-5 py-4 font-semibold text-content">
                          <div className="flex items-center gap-2.5">
                            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>{fineType.replace(/_/g, ' ')}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-content-muted">
                          {fineType}
                        </td>
                        <td className="px-5 py-4 text-right font-mono font-bold text-content">
                          {formatINR(fine.amount)}
                        </td>
                        <td className="px-5 py-4">
                          {isActive ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-navy-800 text-content-muted">
                              <AlertOctagon className="w-3.5 h-3.5" />
                              Suspended
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-content-muted">
                          {updatedAt ? new Date(updatedAt).toLocaleDateString() : 'Initial Seed'}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(fine)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-border text-content transition shadow-2xs"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-amber-500" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditingFine(null);
        }}
        title={`Edit Fine Schedule: ${editingType}`}
        description="Update statutory fine amount or toggle enforcement status"
      >
        <form onSubmit={handleSaveFine} className="space-y-4">
          <div>
            <label
              htmlFor={amountInputId}
              className="block text-xs font-semibold text-content-muted uppercase tracking-wider mb-1.5"
            >
              Fine Amount (in ₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted font-bold">
                ₹
              </span>
              <input
                id={amountInputId}
                type="number"
                min="1"
                max="100000"
                required
                value={formAmount}
                onChange={(e) => {
                  setFormAmount(e.target.value);
                  setConfirmStep(false);
                }}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-border bg-surface dark:bg-slate-800 text-content font-mono text-sm focus:ring-2 focus:ring-amber-400 focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-content-muted mt-1">
              Permissible range: ₹1 to ₹1,00,000
            </p>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-border">
            <label htmlFor={activeToggleId} className="cursor-pointer">
              <p className="text-xs font-semibold text-content">Active Enforcement</p>
              <p className="text-[11px] text-content-muted">
                Allow field officers to issue citations
              </p>
            </label>
            <input
              id={activeToggleId}
              type="checkbox"
              checked={formIsActive}
              onChange={(e) => {
                setFormIsActive(e.target.checked);
                setConfirmStep(false);
              }}
              className="w-4 h-4 rounded border-slate-300 text-amber-500 focus:ring-amber-400 cursor-pointer"
            />
          </div>

          {confirmStep && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-800 dark:text-amber-300 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                Please Confirm Schedule Change
              </p>
              <p>
                Updating tariff for <strong>{editingType}</strong> to{' '}
                <strong>{formatINR(Number(formAmount) || 0)}</strong>. This will be recorded in the
                audit trail.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
            <button
              type="button"
              onClick={() => {
                setEditModalOpen(false);
                setEditingFine(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-content-muted hover:text-content rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-2 text-xs font-semibold rounded-xl shadow-xs transition disabled:opacity-50 ${
                confirmStep
                  ? 'bg-amber-500 hover:bg-amber-600 text-navy-900 font-bold'
                  : 'bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-900 hover:bg-navy-800'
              }`}
            >
              {saving ? 'Saving...' : confirmStep ? 'Confirm & Apply' : 'Review & Update'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default Fines;
