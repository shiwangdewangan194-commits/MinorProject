import { useState, useRef, useEffect } from 'react';
import { ChevronDown, KeyRound, RotateCcw, LogOut } from 'lucide-react';
import { StatusBadge } from '../StatusBadge';

export function UserProfileMenu({ user, isAdmin, onOpenChangePassword, onOpenReset, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U';

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="User account menu"
        className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"
      >
        <div className="w-8 h-8 rounded-xl bg-navy-900 dark:bg-amber-400 text-amber-400 dark:text-navy-900 font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
          {initials}
        </div>
        <div className="hidden sm:block text-left text-xs">
          <div className="font-bold text-content leading-tight">{user?.name || 'User'}</div>
          <div className="text-[10px] text-content-muted capitalize">{user?.role || 'Officer'}</div>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {open && (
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
              setOpen(false);
              onOpenChangePassword();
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
                setOpen(false);
                onOpenReset();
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
              onClick={onLogout}
              className="w-full text-left px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl flex items-center gap-2 transition"
            >
              <LogOut className="w-4 h-4 text-rose-500" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
