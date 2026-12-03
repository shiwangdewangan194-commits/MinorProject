import { AlertCircle, RefreshCw } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';

export function ErrorState({
  title = 'Unable to load data',
  error = null,
  message = null,
  onRetry = null,
  retryLabel = 'Retry',
  className = '',
}) {
  const displayMessage =
    message ||
    (typeof error === 'string'
      ? error
      : getApiErrorMessage(error, 'An unexpected error occurred while loading this section.'));

  return (
    <div
      role="alert"
      className={`p-6 sm:p-8 text-center bg-white dark:bg-surface-card rounded-2xl border border-rose-200 dark:border-rose-900/60 shadow-sm space-y-3 ${className}`}
    >
      <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded-2xl flex items-center justify-center mx-auto border border-rose-100 dark:border-rose-900/40">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h3 className="text-base font-bold text-content">{title}</h3>
        <p className="text-xs sm:text-sm text-content-muted max-w-md mx-auto">{displayMessage}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
