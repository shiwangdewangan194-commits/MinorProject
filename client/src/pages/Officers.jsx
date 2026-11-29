import { useState, useEffect, useCallback } from 'react';
import { officersApi } from '../api/officers';
import { useAuth } from '../auth/AuthContext';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormField } from '../components/FormField';
import { Badge } from '../components/Badge';
import { Skeleton } from '../components/Skeleton';
import { formatINR } from '../utils/format';
import toast from 'react-hot-toast';
import {
  Plus,
  Trash2,
  MapPin,
  Award,
  Search,
  Check,
  X,
  Edit2,
  FileCheck2,
} from 'lucide-react';

export function Officers() {
  const { user: currentUser } = useAuth();
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Officer Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    name: '',
    role: 'officer',
    badge_no: '',
    zone: '',
  });
  const [formErrors, setFormErrors] = useState({});

  // Inline Zone Edit state: { [officerId]: newZoneValue }
  const [editingZoneId, setEditingZoneId] = useState(null);
  const [editingZoneValue, setEditingZoneValue] = useState('');
  const [savingZone, setSavingZone] = useState(false);

  // Delete Dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [officerToDelete, setOfficerToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchOfficers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await officersApi.list();
      const list = Array.isArray(res) ? res : (res?.data || res?.items || []);
      setOfficers(list);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load officers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOfficers();
  }, [fetchOfficers]);

  const openAddModal = () => {
    setFormData({
      username: '',
      password: '',
      name: '',
      role: 'officer',
      badge_no: '',
      zone: '',
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.username.trim()) errors.username = 'Username is required';
    if (!formData.name.trim()) errors.name = 'Full name is required';
    if (!formData.password || formData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters long';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await officersApi.create(formData);
      toast.success(`Officer account for ${formData.name} created successfully.`);
      setModalOpen(false);
      fetchOfficers();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create officer.';
      toast.error(msg);
      if (err.response?.data?.field) {
        setFormErrors((prev) => ({ ...prev, [err.response.data.field]: msg }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEditZone = (officer) => {
    setEditingZoneId(officer.id);
    setEditingZoneValue(officer.zone || '');
  };

  const handleCancelEditZone = () => {
    setEditingZoneId(null);
    setEditingZoneValue('');
  };

  const handleSaveZone = async (officerId) => {
    setSavingZone(true);
    try {
      await officersApi.updateZone(officerId, editingZoneValue.trim());
      toast.success('Patrol zone updated successfully.');
      setEditingZoneId(null);
      fetchOfficers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update zone.');
    } finally {
      setSavingZone(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!officerToDelete) return;
    setDeleting(true);
    try {
      await officersApi.delete(officerToDelete.id);
      toast.success(`Officer ${officerToDelete.name} removed successfully.`);
      setDeleteDialogOpen(false);
      setOfficerToDelete(null);
      fetchOfficers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete officer.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredOfficers = (Array.isArray(officers) ? officers : []).filter((o) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.name?.toLowerCase().includes(q) ||
      o.username?.toLowerCase().includes(q) ||
      o.badge_no?.toLowerCase().includes(q) ||
      o.zone?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <PageHeader
        title="Officer Directory & Authorization"
        subtitle="Manage field enforcement staff, patrol zones, and access credentials"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Officers' }]}
        actions={
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 text-navy-900 rounded-xl text-xs sm:text-sm font-semibold hover:bg-amber-500 transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Officer
          </button>
        }
      />

      {/* Filter / Search Bar */}
      <div className="bg-surface rounded-2xl border border-border-subtle p-3.5 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-content-muted shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, username, badge number, or patrol zone..."
          className="w-full text-xs sm:text-sm bg-transparent text-content-primary placeholder-content-muted focus:outline-hidden"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-content-muted hover:text-content-primary font-medium"
          >
            Clear
          </button>
        )}
      </div>

      {/* Officers Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      ) : filteredOfficers.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-border-subtle p-8 text-center text-content-muted space-y-2">
          <Award className="w-8 h-8 mx-auto text-content-muted opacity-50" />
          <p className="font-semibold text-content-primary">No officers found</p>
          <p className="text-xs">Adjust your search query or add a new officer account.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOfficers.map((officer) => {
            const isSelf = officer.id === currentUser?.id;
            const hasViolations = (officer.violations_count || 0) > 0;
            const isEditingZone = editingZoneId === officer.id;

            return (
              <div
                key={officer.id}
                className="bg-surface rounded-2xl border border-border-subtle shadow-xs p-5 space-y-4 hover:shadow-md transition flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  {/* Top Bar: Initials, Name, Role */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div className="w-11 h-11 rounded-xl bg-navy-900 dark:bg-amber-400 text-amber-400 dark:text-navy-950 font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
                        {officer.name ? officer.name.slice(0, 2).toUpperCase() : 'OF'}
                      </div>
                      <div className="truncate">
                        <h3 className="font-bold text-content-primary text-sm truncate">{officer.name}</h3>
                        <p className="text-xs font-mono text-content-muted">@{officer.username}</p>
                      </div>
                    </div>

                    <Badge variant={officer.role === 'admin' ? 'admin' : 'officer'} size="sm">
                      {officer.role === 'admin' ? 'Admin' : 'Officer'}
                    </Badge>
                  </div>

                  {/* Details: Badge and Patrol Zone */}
                  <div className="space-y-2 text-xs text-content-secondary pt-1">
                    <div className="flex items-center gap-2">
                      <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span>
                        Badge:{' '}
                        <strong className="font-mono text-content-primary">
                          {officer.badge_no || 'Unassigned'}
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                      <div className="flex-1 flex items-center justify-between">
                        {isEditingZone ? (
                          <div className="flex items-center gap-1.5 w-full">
                            <input
                              type="text"
                              value={editingZoneValue}
                              onChange={(e) => setEditingZoneValue(e.target.value)}
                              placeholder="Enter zone name"
                              className="px-2 py-0.5 text-xs rounded border border-border-subtle bg-surface-subtle text-content-primary w-full focus:outline-hidden focus:ring-1 focus:ring-amber-400"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveZone(officer.id)}
                              disabled={savingZone}
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                              title="Save"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEditZone}
                              className="p-1 text-content-muted hover:bg-surface-subtle rounded"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full">
                            <span>
                              Zone:{' '}
                              <span className="font-medium text-content-primary">
                                {officer.zone || 'General Sector'}
                              </span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStartEditZone(officer)}
                              className="p-1 text-content-muted hover:text-content-primary rounded hover:bg-surface-subtle transition"
                              title="Edit patrol zone"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Bar: Stats and Delete Button */}
                <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-content-muted">
                    <FileCheck2 className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-semibold text-content-primary">
                      {officer.violations_count || 0} citations
                    </span>
                    {officer.total_collected !== undefined && (
                      <span className="text-[11px]">
                        ({formatINR(officer.total_collected || 0)})
                      </span>
                    )}
                  </div>

                  {!isSelf && (
                    <button
                      type="button"
                      onClick={() => {
                        setOfficerToDelete(officer);
                        setDeleteDialogOpen(true);
                      }}
                      className="text-content-muted hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                      title={hasViolations ? 'Officer has citations logged' : 'Delete officer account'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Officer Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Officer Account"
        description="Provision new login credentials and assign a patrol sector"
      >
        <form onSubmit={handleCreateOfficer} className="space-y-4">
          <FormField
            label="Full Name"
            name="name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g. Inspector R. K. Sharma"
            error={formErrors.name}
          />

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Username"
              name="username"
              required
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
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              placeholder="••••••••"
              error={formErrors.password}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <FormField
              label="Badge Number"
              name="badge_no"
              value={formData.badge_no}
              onChange={(e) => setFormData({ ...formData, badge_no: e.target.value })}
              placeholder="e.g. DEL-8842"
            />

            <FormField
              label="Patrol Zone"
              name="zone"
              value={formData.zone}
              onChange={(e) => setFormData({ ...formData, zone: e.target.value })}
              placeholder="e.g. Ring Road Sector 4"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-content-secondary uppercase tracking-wider mb-1.5">
              Role Authority
            </label>
            <select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-border-subtle bg-surface text-content-primary focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
            >
              <option value="officer">Field Officer (Standard enforcement permissions)</option>
              <option value="admin">Chief Administrator (Full oversight, reports, fines)</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-border-subtle">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-content-secondary hover:text-content-primary rounded-xl border border-border-subtle hover:bg-surface-subtle transition"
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

      {/* Delete / Block Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setOfficerToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title={
          officerToDelete?.violations_count > 0
            ? 'Cannot Delete Officer'
            : `Delete Officer ${officerToDelete?.name}?`
        }
        description={
          officerToDelete?.violations_count > 0
            ? `Officer ${officerToDelete?.name} has issued ${officerToDelete?.violations_count} citations and cannot be deleted for legal audit retention. Deactivate or reassign their patrol sector instead.`
            : `Are you sure you want to permanently remove officer account @${officerToDelete?.username}? They will immediately lose system access.`
        }
        confirmText={
          officerToDelete?.violations_count > 0 ? 'Understood' : 'Delete Account'
        }
        severity={officerToDelete?.violations_count > 0 ? 'warning' : 'danger'}
        loading={deleting}
      />
    </div>
  );
}

export default Officers;
