import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../auth/AuthContext';
import { adminApi } from '../api/admin';
import { notificationsApi } from '../api/notifications';
import { ConfirmDialog } from './ConfirmDialog';
import { CommandPalette } from './CommandPalette';
import { ChangePasswordModal } from './ChangePasswordModal';
import { StatusBadge } from './StatusBadge';
import toast from 'react-hot-toast';
import {
  Menu,
  RotateCcw,
  Search,
  Bell,
  Sun,
  Moon,
  KeyRound,
  LogOut,
  ChevronDown,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function Topbar({ title, onOpenMobile }) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  // Dark mode state
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  // Modals & Panels
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Notification Counts
  const [notifications, setNotifications] = useState({
    overdueChallans: 0,
    todayViolations: 0,
    totalAlerts: 0,
  });

  const userMenuRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    // Fetch notifications
    let mounted = true;
    notificationsApi
      .getCounts()
      .then((res) => {
        if (mounted && res) {
          setNotifications(res);
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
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
      toast.error(err.response?.data?.message || 'Failed to reset demo data.');
    } finally {
      setResetting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <>
      <header className="h-16 bg-white dark:bg-surface-card border-b border-border px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 transition-colors">
        {/* Left: Mobile hamburger & Page Title */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="p-2 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg md:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="text-lg sm:text-xl font-bold text-content tracking-tight">
            {title}
          </h2>
        </div>

        {/* Right Tools & Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Global Search Command Trigger */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-surface dark:bg-slate-800/80 text-content-muted hover:text-content text-xs font-medium transition shadow-xs"
            title="Search anything (Ctrl+K)"
          >
            <Search className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline">Search...</span>
            <kbd className="hidden md:inline px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-border rounded text-slate-400">
              Ctrl+K
            </kbd>
          </button>

          {/* Notifications Popover */}
          <div ref={notifRef} className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              aria-label="Notifications"
              className="relative p-2 rounded-xl text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <Bell className="w-5 h-5" />
              {notifications.totalAlerts > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-surface-card border border-border rounded-2xl shadow-xl p-3 z-30 space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="text-xs font-bold text-content uppercase tracking-wider">
                    Notifications
                  </span>
                  <span className="text-[11px] text-content-muted">
                    {notifications.totalAlerts} alerts
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div
                    onClick={() => {
                      navigate('/challans?status=overdue');
                      setNotificationsOpen(false);
                    }}
                    className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2.5 cursor-pointer transition"
                  >
                    <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-content">
                        {notifications.overdueChallans} Overdue Challans
                      </div>
                      <div className="text-[11px] text-content-muted">
                        Unpaid for more than 30 days
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => {
                      navigate('/violations');
                      setNotificationsOpen(false);
                    }}
                    className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2.5 cursor-pointer transition"
                  >
                    <AlertTriangle className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-content">
                        {notifications.todayViolations} Violations Today
                      </div>
                      <div className="text-[11px] text-content-muted">
                        Recorded on duty today
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Dark Mode Switch */}
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-600" />}
          </button>

          {/* Admin Reset Button */}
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

          {/* User Menu Dropdown */}
          <div ref={userMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <div className="w-8 h-8 rounded-xl bg-navy-900 dark:bg-amber-400 text-amber-400 dark:text-navy-900 font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                {initials}
              </div>
              <div className="hidden sm:block text-left text-xs">
                <div className="font-bold text-content leading-tight">{user?.name || 'User'}</div>
                <div className="text-[10px] text-content-muted capitalize">
                  {user?.role || 'Officer'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-surface-card border border-border rounded-2xl shadow-xl p-2 z-30 space-y-1">
                <div className="px-3 py-2 border-b border-border">
                  <div className="font-bold text-xs text-content">{user?.name}</div>
                  <div className="text-[11px] text-content-muted">
                    Badge: {user?.badge_no || 'N/A'} • {user?.zone || 'General'}
                  </div>
                  <div className="mt-1.5">
                    <StatusBadge status={user?.role} label={`${user?.role} account`} />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setChangePasswordOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-semibold text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center gap-2 transition"
                >
                  <KeyRound className="w-4 h-4 text-slate-400" />
                  <span>Change Password</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setResetDialogOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl flex items-center gap-2 lg:hidden transition"
                  >
                    <RotateCcw className="w-4 h-4 text-rose-500" />
                    <span>Reset Demo Data</span>
                  </button>
                )}

                <div className="pt-1 border-t border-border">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl flex items-center gap-2 transition"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Command Palette */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Change Password Dialog */}
      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
      />

      {/* Admin Reset Dialog */}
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
