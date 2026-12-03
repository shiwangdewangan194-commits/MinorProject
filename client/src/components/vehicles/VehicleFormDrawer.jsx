import { Drawer } from '../Drawer';
import { FormField } from '../FormField';
import { maskPlateInput } from '../../utils/plate';
import { AlertTriangle, Loader2 } from 'lucide-react';

const VEHICLE_TYPES = ['Car', 'Bike', 'Truck', 'Bus', 'Auto'];

export function VehicleFormDrawer({
  isOpen,
  onClose,
  editingVehicle,
  formData,
  setFormData,
  formErrors,
  duplicatePlateWarning,
  submitting,
  onPlateBlur,
  onSubmit,
}) {
  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={editingVehicle ? 'Edit Vehicle Details' : 'Register New Vehicle'}
      description="Vehicles registered here become immediately eligible for automated violation recording."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            className="sm:col-span-2"
            label="Plate Number"
            name="plate_no"
            required
            disabled={submitting}
            value={formData.plate_no}
            onChange={(e) => setFormData({ ...formData, plate_no: maskPlateInput(e.target.value) })}
            onBlur={onPlateBlur}
            placeholder="KA-01-AB-1234"
            error={formErrors.plate_no}
            inputClassName="font-mono uppercase"
          />
          {duplicatePlateWarning && (
            <p className="sm:col-span-2 text-xs text-amber-600 dark:text-amber-400 font-semibold -mt-2 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{duplicatePlateWarning}</span>
            </p>
          )}

          <FormField
            label="Owner Full Name"
            name="owner_name"
            required
            disabled={submitting}
            value={formData.owner_name}
            onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
            placeholder="e.g. Ramesh Patel"
            error={formErrors.owner_name}
          />

          <FormField
            label="Owner Phone (10 digits)"
            name="owner_phone"
            required
            disabled={submitting}
            value={formData.owner_phone}
            onChange={(e) =>
              setFormData({
                ...formData,
                owner_phone: e.target.value.replace(/\D/g, '').slice(0, 10),
              })
            }
            placeholder="9876543210"
            maxLength={10}
            inputMode="numeric"
            error={formErrors.owner_phone}
            inputClassName="font-mono"
          />

          <FormField
            label="Vehicle Type"
            id="vehicle-type-select"
            name="vehicle_type"
            required
            error={formErrors.vehicle_type}
          >
            <select
              id="vehicle-type-select"
              name="vehicle_type"
              disabled={submitting}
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
          </FormField>

          <FormField
            label="Model Name"
            name="vehicle_model"
            disabled={submitting}
            value={formData.vehicle_model}
            onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
            placeholder="e.g. Honda City"
            error={formErrors.vehicle_model}
          />

          <FormField
            label="Vehicle Color"
            name="vehicle_color"
            disabled={submitting}
            value={formData.vehicle_color}
            onChange={(e) => setFormData({ ...formData, vehicle_color: e.target.value })}
            placeholder="e.g. White"
            error={formErrors.vehicle_color}
          />

          <FormField
            label="National ID / CNIC (Optional)"
            name="owner_cnic"
            disabled={submitting}
            value={formData.owner_cnic}
            onChange={(e) => setFormData({ ...formData, owner_cnic: e.target.value })}
            placeholder="6-20 alphanumeric"
            error={formErrors.owner_cnic}
            inputClassName="font-mono"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
          <button
            type="button"
            onClick={onClose}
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
  );
}
