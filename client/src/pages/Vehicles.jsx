import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { vehiclesApi } from '../api/vehicles';
import { getApiErrorMessage, getApiFieldErrors } from '../api/http';
import { useAuth } from '../auth/AuthContext';
import { useDebounce } from '../hooks/useDebounce';
import { useFetch } from '../hooks/useFetch';
import { DataTable } from '../components/DataTable';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { VehicleFormDrawer } from '../components/vehicles/VehicleFormDrawer';
import { buildVehicleColumns } from '../components/vehicles/VehicleColumns';
import {
  EMPTY_VEHICLE_FORM,
  validateVehicleForm,
  buildVehicleConfirmConfig,
} from '../components/vehicles/vehicleHelpers';
import toast from 'react-hot-toast';
import { Car, Plus, Search } from 'lucide-react';

export function Vehicles() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [revealedPhones, setRevealedPhones] = useState({});

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [duplicatePlateWarning, setDuplicatePlateWarning] = useState('');
  const [formData, setFormData] = useState(EMPTY_VEHICLE_FORM);
  const [formErrors, setFormErrors] = useState({});

  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    vehicle: null,
    action: 'delete',
    title: '',
    message: '',
    explanation: null,
    loading: false,
    severity: 'danger',
    confirmLabel: 'Confirm',
  });

  const loadVehicles = useCallback(
    ({ signal }) =>
      vehiclesApi.list({ q: debouncedSearch, page, pageSize, includeArchived }, { signal }),
    [debouncedSearch, page, pageSize, includeArchived]
  );

  const { data: res, loading, error, refetch } = useFetch(loadVehicles);
  const vehicles = res?.items || [];
  const total = res?.total || 0;

  const openCreateDrawer = () => {
    setEditingVehicle(null);
    setFormData(EMPTY_VEHICLE_FORM);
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
      const lookup = await vehiclesApi.list({ q: formData.plate_no, pageSize: 1 });
      const match = lookup.items?.find(
        (v) => v.plate_no.toUpperCase() === formData.plate_no.toUpperCase()
      );
      setDuplicatePlateWarning(
        match && (!editingVehicle || match.id !== editingVehicle.id)
          ? `Plate ${match.plate_no} is already registered to ${match.owner_name}.`
          : ''
      );
    } catch {
      // Ignore transient blur lookup error
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormErrors({});

    const errors = validateVehicleForm(formData);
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
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Operation failed. Please review inputs.'));
      const mappedFields = getApiFieldErrors(err);
      if (Object.keys(mappedFields).length > 0) {
        setFormErrors(mappedFields);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openConfirm = (vehicle, action, e) => {
    e.stopPropagation();
    setConfirmDialog({
      isOpen: true,
      vehicle,
      action,
      explanation: null,
      loading: false,
      ...buildVehicleConfirmConfig(vehicle, action),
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
        } catch (err) {
          if (err?.code === 'VEHICLE_HAS_VIOLATIONS') {
            setConfirmDialog({
              isOpen: true,
              vehicle,
              action: 'archive',
              title: 'Archive Vehicle Instead',
              message:
                'This vehicle has recorded violations, so it cannot be deleted from the audit trail.',
              explanation:
                err.message ||
                'Archiving retains the audit trail while removing it from active lists.',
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
      } else if (action === 'restore') {
        await vehiclesApi.restore(vehicle.id);
        toast.success(`Vehicle ${vehicle.plate_no} restored to active status.`);
      }
      setConfirmDialog((prev) => ({ ...prev, isOpen: false, loading: false }));
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Operation failed'));
      setConfirmDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  const columns = buildVehicleColumns({
    isAdmin,
    revealedPhones,
    onTogglePhoneReveal: (id, e) => {
      e.stopPropagation();
      setRevealedPhones((prev) => ({ ...prev, [id]: !prev[id] }));
    },
    onOpenEdit: openEditDrawer,
    onOpenConfirm: openConfirm,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
            Vehicle Registry
          </h1>
          <p className="text-xs sm:text-sm text-content-muted mt-0.5">
            Search, register, inspect enforcement histories, and manage registered vehicles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <label className="flex items-center gap-2 text-xs font-semibold text-content cursor-pointer bg-white dark:bg-surface-card px-3 py-2 rounded-xl border border-border shadow-xs">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => {
                  setIncludeArchived(e.target.checked);
                  setPage(1);
                }}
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

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          aria-label="Filter vehicles by plate or owner"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by plate number or owner name..."
          className="w-full pl-10 pr-4 py-2 bg-white dark:bg-surface-card border border-border text-content text-sm rounded-xl outline-none focus:ring-2 focus:ring-amber-400 shadow-xs"
        />
      </div>

      <DataTable
        columns={columns}
        data={vehicles}
        loading={loading}
        error={
          error ? { title: 'Unable to load vehicles', message: getApiErrorMessage(error) } : null
        }
        onRetry={refetch}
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

      <VehicleFormDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        editingVehicle={editingVehicle}
        formData={formData}
        setFormData={setFormData}
        formErrors={formErrors}
        duplicatePlateWarning={duplicatePlateWarning}
        submitting={submitting}
        onPlateBlur={handlePlateBlur}
        onSubmit={handleFormSubmit}
      />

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
