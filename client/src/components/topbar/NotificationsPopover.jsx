import { useState, useRef, useEffect } from 'react';
import { Bell, Clock, AlertTriangle } from 'lucide-react';

export function NotificationsPopover({ notifications, onNavigate }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative p-2 rounded-xl text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 transition"
      >
        <Bell className="w-5 h-5" />
        {notifications.totalAlerts > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
        )}
      </button>

      {open && (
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
            <button
              type="button"
              onClick={() => {
                onNavigate('/challans?status=overdue');
                setOpen(false);
              }}
              className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2.5 transition"
            >
              <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-content">
                  {notifications.overdueChallans} Overdue Challans
                </div>
                <div className="text-[11px] text-content-muted">Unpaid for more than 30 days</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                onNavigate('/violations');
                setOpen(false);
              }}
              className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2.5 transition"
            >
              <AlertTriangle className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-content">
                  {notifications.todayViolations} Violations Today
                </div>
                <div className="text-[11px] text-content-muted">Recorded on duty today</div>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
