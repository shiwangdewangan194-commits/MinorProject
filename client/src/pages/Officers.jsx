import { useState, useCallback } from 'react';
import { officersApi } from '../api/officers';
import { getApiErrorMessage, getApiFieldErrors } from '../api/http';
import { useAuth } from '../auth/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { PageHeader } from '../components/PageHeader';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { OfficerCard } from '../components/officers/OfficerCard';
import { AddOfficerModal } from '../components/officers/AddOfficerModal';
import toast from 'react-hot-toast';
import { Plus, Award, Search } from 'lucide-react';

export function Officers() {
  const { user: currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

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

  const [editingZoneId, setEditingZoneId] = useState(null);
  const [editingZoneValue, setEditingZoneValue] = useState('');
  const [savingZone, setSavingZone] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [officerToDelete, setOfficerToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadOfficers = useCallback(async ({ signal }) => {
    const res = await officersApi.list({ signal });
    return Array.isArray(res) ? res : res?.data || res?.items || [];
  }, []);

  const {
    data: officersData,
    loading,
    error,
    refetch,
  } = useFetch(loadOfficers, { initialData: [] });
  const officers = Array.isArray(officersData) ? officersData : [];

  const openAddModal = () => {
    setFormData({ username: '', password: '', name: '', role: 'officer', badge_no: '', zone: '' });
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
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create officer.'));
      const mappedFields = getApiFieldErrors(err);
      if (Object.keys(mappedFields).length > 0) {
        setFormErrors((prev) => ({ ...prev, ...mappedFields }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveZone = async (officerId) => {
    setSavingZone(true);
    try {
      await officersApi.updateZone(officerId, editingZoneValue.trim());
      toast.success('Patrol zone updated successfully.');
      setEditingZoneId(null);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update zone.'));
    } finally {
      setSavingZone(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!officerToDelete) return;
    if ((officerToDelete.violations_count || 0) > 0) {
      setDeleteDialogOpen(false);
      setOfficerToDelete(null);
      return;
    }

    setDeleting(true);
    try {
      await officersApi.delete(officerToDelete.id);
      toast.success(`Officer ${officerToDelete.name} removed successfully.`);
      setDeleteDialogOpen(false);
      setOfficerToDelete(null);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Cannot delete officer.'));
    } finally {
      setDeleting(false);
    }
  };

  const filteredOfficers = officers.filter((o) => {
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
      <PageHeader
        title="Officer Directory & Authorization"
        description="Manage field enforcement staff, patrol zones, and access credentials"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Officers' }]}
        action={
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

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-3.5 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-content-muted shrink-0" />
        <input
          type="text"
          aria-label="Search officers"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name, username, badge number, or patrol zone..."
          className="w-full text-xs sm:text-sm bg-transparent text-content placeholder-content-muted focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-xs text-content-muted hover:text-content font-medium"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load officers" error={error} onRetry={refetch} />
      ) : filteredOfficers.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No officers found"
          description="Adjust your search query or add a new officer account."
          actionLabel="Add Officer"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOfficers.map((officer) => (
            <OfficerCard
              key={officer.id}
              officer={officer}
              isSelf={officer.id === currentUser?.id}
              isEditingZone={editingZoneId === officer.id}
              editingZoneValue={editingZoneValue}
              setEditingZoneValue={setEditingZoneValue}
              savingZone={savingZone}
              onStartEditZone={(off) => {
                setEditingZoneId(off.id);
                setEditingZoneValue(off.zone || '');
              }}
              onSaveZone={handleSaveZone}
              onCancelEditZone={() => {
                setEditingZoneId(null);
                setEditingZoneValue('');
              }}
              onPromptDelete={(off) => {
                setOfficerToDelete(off);
                setDeleteDialogOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <AddOfficerModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        formData={formData}
        setFormData={setFormData}
        formErrors={formErrors}
        submitting={submitting}
        onSubmit={handleCreateOfficer}
      />

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setOfficerToDelete(null);
        }}
        onConfirm={handleDeleteConfirm}
        title={
          (officerToDelete?.violations_count || 0) > 0
            ? 'Cannot Delete Officer'
            : `Delete Officer ${officerToDelete?.name}?`
        }
        message={
          (officerToDelete?.violations_count || 0) > 0
            ? `Officer ${officerToDelete?.name} has issued ${officerToDelete?.violations_count} citations and cannot be deleted for legal audit retention.`
            : `Are you sure you want to permanently remove officer account @${officerToDelete?.username}? They will immediately lose system access.`
        }
        confirmLabel={
          (officerToDelete?.violations_count || 0) > 0 ? 'Understood' : 'Delete Account'
        }
        severity={(officerToDelete?.violations_count || 0) > 0 ? 'warning' : 'danger'}
        loading={deleting}
      />
    </div>
  );
}

export default Officers;
