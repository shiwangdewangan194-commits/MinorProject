import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { adminApi } from '../api/admin';
import { notificationsApi } from '../api/notifications';
import { getApiErrorMessage } from '../api/http';
import { ConfirmDialog } from './ConfirmDialog';
import { CommandPalette } from './CommandPalette';
import { ChangePasswordModal } from './ChangePasswordModal';
import { NotificationsPopover } from './topbar/NotificationsPopover';
import { UserProfileMenu } from './topbar/UserProfileMenu';
import toast from 'react-hot-toast';
import { Menu, RotateCcw, Search, Sun, Moon } from 'lucide-react';

export function Topbar({ title, onOpenMobile }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const [notifications, setNotifications] = useState({
    overdueChallans: 0,
    todayViolations: 0,
    totalAlerts: 0,
  });

  useEffect(() => {
    const controller = new AbortController();
    notificationsApi
      .getCounts({ signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted && res) {
          setNotifications(res);
        }
      })
      .catch(() => {});

    return () => {
      controller.abort();
    };
  }, []);

  const toggleDarkMode = () => {
    const nextDark = !isDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tms_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tms_theme', 'light');
    }
  };

  const handleResetConfirm = async () => {
    setResetting(true);
    try {
      await adminApi.resetDemoData('RESET');
      toast.success('System demo data reset successfully.');
      setResetDialogOpen(false);
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to reset demo data.'));
    } finally {
      setResetting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      <header className="h-16 bg-white dark:bg-surface-card border-b border-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 transition-colors">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="p-2 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg md:hidden shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="text-base sm:text-xl font-bold text-content tracking-tight truncate">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 rounded-xl border border-border bg-surface dark:bg-slate-800/80 text-content-muted hover:text-content text-xs font-medium transition shadow-xs"
            title="Search anything (Ctrl+K)"
            aria-label="Open search command palette"
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline">Search...</span>
            <kbd className="hidden md:inline px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-border rounded text-slate-400">
              Ctrl+K
            </kbd>
          </button>

          <NotificationsPopover notifications={notifications} onNavigate={navigate} />

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {isDark ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setResetDialogOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900 rounded-xl transition shadow-xs"
              title="Reset database to default demo rows"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          )}

          <UserProfileMenu
            user={user}
            isAdmin={isAdmin}
            onOpenChangePassword={() => setChangePasswordOpen(true)}
            onOpenReset={() => setResetDialogOpen(true)}
            onLogout={handleLogout}
          />
        </div>
      </header>

      <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />

      <ConfirmDialog
        isOpen={resetDialogOpen}
        onClose={() => setResetDialogOpen(false)}
        onConfirm={handleResetConfirm}
        title="Reset Demo Database"
        message="This operation will purge vehicle registrations, recorded violations, and challan payments, and re-populate the standard demo dataset."
        confirmLabel="Reset System Data"
        requireInput="RESET"
        inputPrompt="Type RESET to confirm system reset:"
        loading={resetting}
        severity="danger"
      />
    </>
  );
}
