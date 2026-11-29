import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { vehiclesApi } from '../api/vehicles';
import { useAuth } from '../auth/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { DataTable } from '../components/DataTable';
import { Drawer } from '../components/Drawer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBadge } from '../components/StatusBadge';
import { maskPlateInput } from '../utils/plate';
import toast from 'react-hot-toast';
import {
  Car,
  Plus,
  Search,
  Eye,
  EyeOff,
  Archive,
  RotateCcw,
  Trash2,
  Edit2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

const VEHICLE_TYPES = ['Car', 'Bike', 'Truck', 'Bus', 'Auto'];

function maskPhoneNumber(phone) {
  if (!phone || phone.length < 10) return phone;
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length !== 10) return phone;
  return `${digits.slice(0, 2)}XXX XX${digits.slice(7)}`;
}

export function Vehicles() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Admin filter toggle: show active vs archived
  const [includeArchived, setIncludeArchived] = useState(false);

  // Revealed phone row IDs
  const [revealedPhones, setRevealedPhones] = useState({});

  // Drawer Form State (Add / Edit)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [duplicatePlateWarning, setDuplicatePlateWarning] = useState('');

  const [formData, setFormData] = useState({
    plate_no: '',
    owner_name: '',
    owner_phone: '',
    owner_cnic: '',
    vehicle_type: 'Car',
    vehicle_model: '',
    vehicle_color: '',
  });
  const [formErrors, setFormErrors] = useState({});

  // ConfirmDialog State (Delete / Archive)
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    vehicle: null,
    action: 'delete', // 'delete' or 'archive' or 'restore'
    title: '',
    message: '',
    explanation: null,
    loading: false,
    severity: 'danger',
    confirmLabel: 'Confirm',
  });

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await vehiclesApi.list({
        q: debouncedSearch,
        page,
        pageSize,
        includeArchived,
      });
      setVehicles(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page, pageSize, includeArchived]);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const togglePhoneReveal = (id, e) => {
    e.stopPropagation();
    setRevealedPhones((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const openCreateDrawer = () => {
    setEditingVehicle(null);
    setFormData({
      plate_no: '',
      owner_name: '',
      owner_phone: '',
      owner_cnic: '',
      vehicle_type: 'Car',
      vehicle_model: '',
      vehicle_color: '',
    });
    setFormErrors({});
    setDuplicatePlateWarning('');
    setDrawerOpen(true);
  };

  const openEditDrawer = (vehicle, e) => {
    e.stopPropagation();
    setEditingVehicle(vehicle);
    setFormData({
      plate_no: vehicle.plate_no,
      owner_name: vehicle.owner_name,
      owner_phone: vehicle.owner_phone,
      owner_cnic: vehicle.owner_cnic || '',
      vehicle_type: vehicle.vehicle_type,
      vehicle_model: vehicle.vehicle_model || '',
      vehicle_color: vehicle.vehicle_color || '',
    });
    setFormErrors({});
    setDuplicatePlateWarning('');
    setDrawerOpen(true);
  };

  const handlePlateBlur = async () => {
    if (!formData.plate_no.trim()) return;
    if (editingVehicle && editingVehicle.plate_no === formData.plate_no) return;

    try {
      const res = await vehiclesApi.list({ q: formData.plate_no, pageSize: 1 });
      const match = res.items?.find(
        (v) => v.plate_no.toUpperCase() === formData.plate_no.toUpperCase()
      );
      if (match && (!editingVehicle || match.id !== editingVehicle.id)) {
        setDuplicatePlateWarning(`Plate ${match.plate_no} is already registered to ${match.owner_name}.`);
      } else {
        setDuplicatePlateWarning('');
      }
    } catch (_e) {
      // Ignore
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});

    const errors = {};
    if (!formData.plate_no.trim()) errors.plate_no = 'Plate number is required';
    if (!formData.owner_name.trim()) errors.owner_name = 'Owner name is required';
    if (!formData.owner_phone.trim()) errors.owner_phone = 'Phone number is required';
    else if (!/^[6-9]\d{9}$/.test(formData.owner_phone.replace(/\D/g, ''))) {
      errors.owner_phone = 'Phone must be exactly 10 digits starting with 6-9';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      if (editingVehicle) {
        await vehiclesApi.update(editingVehicle.id, formData);
        toast.success(`Vehicle ${formData.plate_no} updated successfully!`);
      } else {
        await vehiclesApi.create(formData);
        toast.success(`Vehicle ${formData.plate_no} registered successfully!`);
      }
      setDrawerOpen(false);
      fetchVehicles();
    } catch (err) {
      const msg = err.response?.data?.message || 'Operation failed. Please review inputs.';
      toast.error(msg);
      if (err.response?.data?.details) {
        setFormErrors(err.response.data.details);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Open Delete confirmation dialog with violations awareness
  const promptDelete = (vehicle, e) => {
    e.stopPropagation();
    setConfirmDialog({
      isOpen: true,
      vehicle,
      action: 'delete',
      title: `Delete Vehicle ${vehicle.plate_no}`,
      message: `Are you sure you want to delete vehicle ${vehicle.plate_no} registered to ${vehicle.owner_name}?`,
      explanation: null,
      loading: false,
      severity: 'danger',
      confirmLabel: 'Permanently Delete',
    });
  };

  // Open Archive confirmation dialog
  const promptArchive = (vehicle, e) => {
    e.stopPropagation();
    setConfirmDialog({
      isOpen: true,
      vehicle,
      action: 'archive',
      title: `Archive Vehicle ${vehicle.plate_no}`,
      message: `Archiving hides vehicle ${vehicle.plate_no} from enforcement lists and plate lookups while safely retaining historical violation and challan records.`,
      explanation: null,
      loading: false,
      severity: 'warning',
      confirmLabel: 'Archive Vehicle',
    });
  };

  // Open Restore confirmation dialog
  const promptRestore = (vehicle, e) => {
    e.stopPropagation();
    setConfirmDialog({
      isOpen: true,
      vehicle,
      action: 'restore',
      title: `Restore Vehicle ${vehicle.plate_no}`,
      message: `Restoring returns vehicle ${vehicle.plate_no} to active enforcement status.`,
      explanation: null,
      loading: false,
      severity: 'default',
      confirmLabel: 'Restore to Active',
    });
  };

  const handleConfirmAction = async () => {
    const { vehicle, action } = confirmDialog;
    if (!vehicle) return;

    setConfirmDialog((prev) => ({ ...prev, loading: true }));

    try {
      if (action === 'delete') {
        try {
          await vehiclesApi.delete(vehicle.id);
          toast.success(`Vehicle ${vehicle.plate_no} deleted successfully.`);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false, loading: false }));
          fetchVehicles();
        } catch (err) {
          if (err.response?.data?.error === 'VEHICLE_HAS_VIOLATIONS') {
            // Explain why it cannot be deleted and offer archive
            setConfirmDialog({
              isOpen: true,
              vehicle,
              action: 'archive',
              title: `Archive Vehicle Instead`,
              message: `This vehicle has recorded violations, so it cannot be deleted from the audit trail.`,
              explanation: err.response.data.message || 'Archiving retains the audit trail while removing it from active lists.',
              loading: false,
              severity: 'warning',
              confirmLabel: 'Archive Vehicle Now',
            });
            return;
          }
          throw err;
        }
      } else if (action === 'archive') {
        await vehiclesApi.archive(vehicle.id);
        toast.success(`Vehicle ${vehicle.plate_no} archived successfully.`);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false, loading: false }));
        fetchVehicles();
      } else if (action === 'restore') {
        await vehiclesApi.restore(vehicle.id);
        toast.success(`Vehicle ${vehicle.plate_no} restored to active status.`);
        setConfirmDialog((prev) => ({ ...prev, isOpen: false, loading: false }));
        fetchVehicles();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  const columns = [
    {
      header: 'Plate No',
      accessor: 'plate_no',
      cell: (row) => (
        <span className="font-mono font-bold text-xs text-content bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-border">
          {row.plate_no}
        </span>
      ),
    },
    {
      header: 'Owner Name',
      accessor: 'owner_name',
      cell: (row) => (
        <div>
          <div className="font-bold text-content">{row.owner_name}</div>
          {row.owner_cnic && (
            <div className="text-[11px] text-content-muted font-mono">
              ID: {row.owner_cnic.slice(0, 4)}••••{row.owner_cnic.slice(-2)}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Phone',
      accessor: 'owner_phone',
      cell: (row) => {
        const isRevealed = Boolean(revealedPhones[row.id]);
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs text-content">
            <span>{isRevealed ? row.owner_phone : maskPhoneNumber(row.owner_phone)}</span>
            <button
              type="button"
              onClick={(e) => togglePhoneReveal(row.id, e)}
              className="p-1 text-slate-400 hover:text-content rounded"
              title={isRevealed ? 'Hide phone number' : 'Click to reveal phone number'}
            >
              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      },
    },
    {
      header: 'Type & Model',
      accessor: 'vehicle_type',
      cell: (row) => (
        <div>
          <div className="font-semibold text-content">{row.vehicle_type}</div>
          <div className="text-xs text-content-muted">
            {row.vehicle_model || 'Standard'}{row.vehicle_color ? ` • ${row.vehicle_color}` : ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'archived_at',
      cell: (row) => (
        <StatusBadge
          status={row.archived_at ? 'archived' : 'active'}
          label={row.archived_at ? 'Archived' : 'Active'}
        />
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={(e) => openEditDrawer(row, e)}
            className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="Edit vehicle details"
          >
            <Edit2 className="w-4 h-4" />
          </button>

          {row.archived_at ? (
            isAdmin && (
              <button
                type="button"
                onClick={(e) => promptRestore(row, e)}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition"
                title="Restore vehicle to active status"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={(e) => promptArchive(row, e)}
                className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                title="Archive vehicle"
              >
                <Archive className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => promptDelete(row, e)}
                className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                title="Delete vehicle"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
            Vehicle Registry
          </h1>
          <p className="text-xs sm:text-sm text-content-muted mt-0.5">
            Search, register, inspect enforcement histories, and manage registered vehicles
          </p>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <label className="flex items-center gap-2 text-xs font-semibold text-content cursor-pointer bg-white dark:bg-surface-card px-3 py-2 rounded-xl border border-border shadow-xs">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => setIncludeArchived(e.target.checked)}
                className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 w-4 h-4"
              />
              <span>Include Archived</span>
            </label>
          )}

          <button
            type="button"
            onClick={openCreateDrawer}
            className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 rounded-xl text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Register Vehicle</span>
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by plate number or owner name..."
          className="w-full pl-10 pr-4 py-2 bg-white dark:bg-surface-card border border-border text-content text-sm rounded-xl outline-none focus:ring-2 focus:ring-amber-400 shadow-xs"
        />
      </div>

      {/* Data Table with Click to Vehicle Detail */}
      <DataTable
        columns={columns}
        data={vehicles}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        emptyIcon={Car}
        emptyTitle="No vehicles found"
        emptyDescription="No vehicles match the query or filter criteria."
        emptyActionLabel="Register First Vehicle"
        onEmptyAction={openCreateDrawer}
        onRowClick={(row) => navigate(`/vehicles/${row.id}`)}
      />

      {/* Add / Edit Vehicle Drawer */}
      <Drawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingVehicle ? 'Edit Vehicle Details' : 'Register New Vehicle'}
        description="Vehicles registered here become immediately eligible for automated violation recording."
      >
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Plate Number *
              </label>
              <input
                type="text"
                value={formData.plate_no}
                onChange={(e) =>
                  setFormData({ ...formData, plate_no: maskPlateInput(e.target.value) })
                }
                onBlur={handlePlateBlur}
                placeholder="KA-01-AB-1234"
                required
                className="w-full px-3.5 py-2.5 font-mono text-sm uppercase bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
              {duplicatePlateWarning && (
                <p className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-1 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{duplicatePlateWarning}</span>
                </p>
              )}
              {formErrors.plate_no && (
                <p className="text-xs text-rose-600 mt-1">{formErrors.plate_no}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Owner Full Name *
              </label>
              <input
                type="text"
                value={formData.owner_name}
                onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                placeholder="e.g. Ramesh Patel"
                required
                className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
              {formErrors.owner_name && (
                <p className="text-xs text-rose-600 mt-1">{formErrors.owner_name}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Owner Phone (10 digits) *
              </label>
              <input
                type="text"
                value={formData.owner_phone}
                onChange={(e) =>
                  setFormData({ ...formData, owner_phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                }
                placeholder="9876543210"
                required
                maxLength={10}
                className="w-full px-3.5 py-2.5 font-mono text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
              {formErrors.owner_phone && (
                <p className="text-xs text-rose-600 mt-1">{formErrors.owner_phone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Vehicle Type *
              </label>
              <select
                value={formData.vehicle_type}
                onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              >
                {VEHICLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Model Name
              </label>
              <input
                type="text"
                value={formData.vehicle_model}
                onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
                placeholder="e.g. Honda City"
                className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                Vehicle Color
              </label>
              <input
                type="text"
                value={formData.vehicle_color}
                onChange={(e) => setFormData({ ...formData, vehicle_color: e.target.value })}
                placeholder="e.g. White"
                className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-content uppercase tracking-wider mb-1">
                National ID / CNIC (Optional)
              </label>
              <input
                type="text"
                value={formData.owner_cnic}
                onChange={(e) => setFormData({ ...formData, owner_cnic: e.target.value })}
                placeholder="6-20 alphanumeric"
                className="w-full px-3.5 py-2.5 font-mono text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold text-content-muted hover:text-content rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 rounded-xl text-xs font-bold shadow-md flex items-center gap-2 transition disabled:opacity-50"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingVehicle ? 'Update Vehicle' : 'Register Vehicle'}</span>
            </button>
          </div>
        </form>
      </Drawer>

      {/* Confirmation Dialog for Delete, Archive, and Restore */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmAction}
        title={confirmDialog.title}
        message={confirmDialog.message}
        explanation={confirmDialog.explanation}
        confirmLabel={confirmDialog.confirmLabel}
        loading={confirmDialog.loading}
        severity={confirmDialog.severity}
      />
    </div>
  );
}
