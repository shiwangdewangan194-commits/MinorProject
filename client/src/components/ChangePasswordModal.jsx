import { useState, useId } from 'react';
import { Modal } from './Modal';
import { authApi } from '../api/auth';
import { getApiErrorMessage } from '../api/http';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Loader2 } from 'lucide-react';

function getPasswordStrength(pass) {
  if (!pass) return { score: 0, label: '', color: '' };
  let score = 0;
  if (pass.length >= 8) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
  if (score <= 3) return { score: 2, label: 'Medium', color: 'bg-amber-500' };
  return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
}

export function ChangePasswordModal({ isOpen, onClose }) {
  const currentId = useId();
  const newId = useId();
  const confirmId = useId();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = getPasswordStrength(newPassword);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword) {
      setError('Please enter your current password.');
      return;
    }

    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    if (currentPassword === newPassword) {
      setError('New password must be different from current password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success(res.message || 'Password changed successfully!');
      handleClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update password. Verify current password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Change Password" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="text-xs text-content-muted bg-slate-50 dark:bg-slate-900/40 p-3 rounded-xl border border-border">
          Changing your password will immediately sign out all other active sessions across devices.
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl text-rose-700 dark:text-rose-300 text-xs font-medium"
          >
            {error}
          </div>
        )}

        <div className="space-y-1">
          <label htmlFor={currentId} className="block text-xs font-semibold text-content">
            Current Password
          </label>
          <div className="relative">
            <input
              id={currentId}
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3 py-2 pr-10 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              onClick={() => setShowCurrent(!showCurrent)}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-content"
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor={newId} className="block text-xs font-semibold text-content">
            New Password
          </label>
          <div className="relative">
            <input
              id={newId}
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="w-full px-3 py-2 pr-10 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400"
            />
            <button
              type="button"
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              onClick={() => setShowNew(!showNew)}
              className="absolute right-3 top-2.5 text-slate-400 hover:text-content"
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Strength Meter */}
          {newPassword && (
            <div className="pt-1.5 space-y-1">
              <div className="flex gap-1 h-1.5 w-full bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${strength.color}`}
                  style={{ width: `${(strength.score / 3) * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-content-muted">
                <span>
                  Strength: <strong className="text-content font-semibold">{strength.label}</strong>
                </span>
                <span>Min 8 characters</span>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label htmlFor={confirmId} className="block text-xs font-semibold text-content">
            Confirm New Password
          </label>
          <input
            id={confirmId}
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full px-3 py-2 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-xs font-medium text-content-muted hover:text-content rounded-xl"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-500 dark:hover:bg-amber-600 dark:text-navy-900 text-xs font-bold rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>
    </Modal>
  );
}
