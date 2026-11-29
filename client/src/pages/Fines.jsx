import { useState, useEffect, useCallback } from 'react';
import { finesApi } from '../api/fines';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import { formatINR } from '../utils/format';
import toast from 'react-hot-toast';
import {
  Edit2,
  CheckCircle2,
  AlertOctagon,
  ShieldAlert,
} from 'lucide-react';

export function Fines() {
  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingFine, setEditingFine] = useState(null);
  const [formAmount, setFormAmount] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmStep, setConfirmStep] = useState(false);

  const fetchFines = useCallback(async () => {
    setLoading(true);
    try {
      const res = await finesApi.list();
      const list = Array.isArray(res) ? res : (res?.fines || res?.data || []);
      setFines(list);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load fines schedule');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFines();
  }, [fetchFines]);

  const handleOpenEdit = (fine) => {
    setEditingFine(fine);
    setFormAmount(String(fine.amount));
    setFormIsActive(Boolean(fine.isActive));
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
    if (isNaN(amountNum) || amountNum < 1 || amountNum > 100000) {
      toast.error('Fine amount must be between ₹1 and ₹1,00,000');
      return;
    }

    setSaving(true);
    try {
      await finesApi.update(editingFine.type, {
        amount: amountNum,
        is_active: formIsActive,
      });
      toast.success(`Fine schedule for "${editingFine.type.replace(/_/g, ' ')}" updated.`);
      setEditModalOpen(false);
      setEditingFine(null);
      fetchFines();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update fine schedule.');
    } finally {
      setSaving(false);
    }
  };

  // Metrics
  const safeFines = Array.isArray(fines) ? fines : [];
  const activeCount = safeFines.filter((f) => f.is_active || f.isActive).length;
  const amounts = safeFines.map((f) => f.amount || 0);
  const maxFine = amounts.length ? Math.max(...amounts) : 0;
  const avgFine = amounts.length ? Math.round(amounts.reduce((a, b) => a + b, 0) / amounts.length) : 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <PageHeader
        title="Fines & Penalties Schedule"
        subtitle="Statutory monetary penalties by violation category with live server enforcement"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Fines Schedule' }]}
      />

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-secondary">Configured Offenses</span>
          <p className="mt-1 text-2xl font-bold text-content-primary">{fines.length}</p>
          <p className="text-[11px] text-content-muted">Statutory fine types</p>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-secondary">Active Enforcements</span>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{activeCount}</p>
          <p className="text-[11px] text-content-muted">Active for citations</p>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-secondary">Highest Statutory Fine</span>
          <p className="mt-1 text-2xl font-bold font-mono text-content-primary">{formatINR(maxFine)}</p>
          <p className="text-[11px] text-content-muted">Maximum tariff</p>
        </div>

        <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs">
          <span className="text-xs font-semibold text-content-secondary">Average Tariff</span>
          <p className="mt-1 text-2xl font-bold font-mono text-content-primary">{formatINR(avgFine)}</p>
          <p className="text-[11px] text-content-muted">Mean offense cost</p>
        </div>
      </div>

      {/* Fines Table */}
      <div className="bg-surface rounded-2xl border border-border-subtle shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-subtle flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-content-primary">Statutory Violation Tariffs</h2>
            <p className="text-xs text-content-muted">
              Server-enforced fine schedules. Changes are instantly cached and written to the audit log.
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
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                <tr>
                  <th className="px-5 py-3.5">Violation Offense</th>
                  <th className="px-5 py-3.5">System Code</th>
                  <th className="px-5 py-3.5 text-right">Statutory Fine</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Last Updated</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {(Array.isArray(fines) ? fines : []).map((fine) => (
                  <tr key={fine.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="px-5 py-4 font-semibold text-content-primary flex items-center gap-2.5">
                      <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                      <span className="capitalize">{(fine.violation_type || fine.type || '').replace(/_/g, ' ')}</span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-content-muted">{fine.violation_type || fine.type}</td>
                    <td className="px-5 py-4 text-right font-mono font-bold text-content-primary">
                      {formatINR(fine.amount)}
                    </td>
                    <td className="px-5 py-4">
                      {fine.is_active || fine.isActive ? (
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
                      {fine.updated_at || fine.updatedAt ? new Date(fine.updated_at || fine.updatedAt).toLocaleDateString() : 'Initial Seed'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(fine)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-content-primary transition shadow-2xs"
                      >
                        <Edit2 className="w-3.5 h-3.5 text-amber-500" />
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Fine Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditingFine(null);
        }}
        title={`Edit Fine Schedule: ${editingFine?.type?.replace(/_/g, ' ').toUpperCase()}`}
        description="Update statutory fine amount or toggle enforcement status"
      >
        <form onSubmit={handleSaveFine} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-content-secondary uppercase tracking-wider mb-1.5">
              Fine Amount (in ₹)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted font-bold">
                ₹
              </span>
              <input
                type="number"
                min="1"
                max="100000"
                required
                value={formAmount}
                onChange={(e) => {
                  setFormAmount(e.target.value);
                  setConfirmStep(false);
                }}
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-border-subtle bg-surface text-content-primary font-mono text-sm focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </div>
            <p className="text-[11px] text-content-muted mt-1">Permissible range: ₹1 to ₹1,00,000</p>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-surface-subtle rounded-xl border border-border-subtle">
            <div>
              <p className="text-xs font-semibold text-content-primary">Active Enforcement</p>
              <p className="text-[11px] text-content-muted">Allow field officers to issue citations</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formIsActive}
                onChange={(e) => {
                  setFormIsActive(e.target.checked);
                  setConfirmStep(false);
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 dark:bg-navy-800 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-400"></div>
            </label>
          </div>

          {confirmStep && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-xs text-amber-800 dark:text-amber-300 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-amber-600" />
                Please Confirm Schedule Change
              </p>
              <p>
                Updating tariff for <strong>{editingFine?.type}</strong> to{' '}
                <strong>{formatINR(Number(formAmount) || 0)}</strong>. This will be recorded in the audit trail.
              </p>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => {
                setEditModalOpen(false);
                setEditingFine(null);
              }}
              className="px-4 py-2 text-xs font-semibold text-content-secondary hover:text-content-primary rounded-xl border border-border-subtle hover:bg-surface-subtle transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-2 text-xs font-semibold rounded-xl shadow-xs transition ${
                confirmStep
                  ? 'bg-amber-500 hover:bg-amber-600 text-navy-950 font-bold'
                  : 'bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-950 hover:bg-navy-800'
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
