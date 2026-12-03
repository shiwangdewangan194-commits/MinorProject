import { Modal } from '../Modal';
import { FormField } from '../FormField';

export function AddOfficerModal({
  isOpen,
  onClose,
  formData,
  setFormData,
  formErrors,
  submitting,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Officer Account"
      description="Provision new login credentials and assign a patrol sector"
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField
          label="Full Name"
          name="name"
          required
          disabled={submitting}
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g. Inspector R. K. Sharma"
          error={formErrors.name}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            label="Username"
            name="username"
            required
            disabled={submitting}
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
            placeholder="e.g. officer_sharma"
            error={formErrors.username}
          />

          <FormField
            label="Password (min 8 chars)"
            name="password"
            type="password"
            required
            disabled={submitting}
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            placeholder="••••••••"
            error={formErrors.password}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            label="Badge Number"
            name="badge_no"
            disabled={submitting}
            value={formData.badge_no}
            onChange={(e) => setFormData({ ...formData, badge_no: e.target.value })}
            placeholder="e.g. DEL-8842"
            error={formErrors.badge_no}
          />

          <FormField
            label="Patrol Zone"
            name="zone"
            disabled={submitting}
            value={formData.zone}
            onChange={(e) => setFormData({ ...formData, zone: e.target.value })}
            placeholder="e.g. Ring Road Sector 4"
            error={formErrors.zone}
          />
        </div>

        <FormField label="Role Authority" id="officer-role-select" name="role">
          <select
            id="officer-role-select"
            disabled={submitting}
            value={formData.role}
            onChange={(e) => setFormData({ ...formData, role: e.target.value })}
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border bg-surface dark:bg-slate-800 text-content focus:ring-2 focus:ring-amber-400 focus:outline-none"
          >
            <option value="officer">Field Officer (Standard enforcement permissions)</option>
            <option value="admin">Chief Administrator (Full oversight, reports, fines)</option>
          </select>
        </FormField>

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-xs font-semibold text-content-muted hover:text-content rounded-xl border border-border hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 text-xs font-semibold bg-amber-400 text-navy-900 rounded-xl hover:bg-amber-500 transition shadow-xs disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Account'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
