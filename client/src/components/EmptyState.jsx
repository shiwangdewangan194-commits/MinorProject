import { Inbox } from 'lucide-react';

export function EmptyState({
  icon: ComponentIcon = Inbox,
  title = 'No records found',
  description = 'There are no items to display at this moment.',
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center p-8 sm:p-12 border border-dashed border-border rounded-2xl bg-surface dark:bg-surface-card ${className}`}
    >
      <div className="w-14 h-14 bg-surface-muted dark:bg-slate-800 rounded-2xl flex items-center justify-center text-content-muted mb-3 shadow-inner">
        <ComponentIcon className="w-7 h-7 text-content-muted" />
      </div>
      <h3 className="text-base font-semibold text-content mb-1">{title}</h3>
      <p className="text-xs sm:text-sm text-content-muted max-w-sm mb-5">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2 bg-amber-400 text-navy-900 rounded-xl text-xs sm:text-sm font-semibold hover:bg-amber-500 transition shadow-sm active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
