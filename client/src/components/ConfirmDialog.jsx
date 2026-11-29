import { useState } from 'react';
import { AlertTriangle, AlertCircle, Loader2 } from 'lucide-react';
import { Modal } from './Modal';

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  message,
  explanation = null,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  requireInput = null, // e.g. "RESET"
  inputPrompt = 'Type confirmation below to proceed:',
  loading = false,
  severity = 'danger', // 'danger' | 'default' | 'warning'
  danger = true,
}) {
  const [typedConfirmation, setTypedConfirmation] = useState('');

  const effectiveSeverity = severity || (danger ? 'danger' : 'default');
  const isConfirmed = requireInput ? typedConfirmation === requireInput : true;

  const handleConfirm = async () => {
    if (!isConfirmed || loading) return;
    await onConfirm();
    setTypedConfirmation('');
  };

  const handleClose = () => {
    if (loading) return;
    setTypedConfirmation('');
    onClose();
  };

  const severityStyles = {
    danger: {
      iconBg: 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 border-rose-200 dark:border-rose-900',
      btn: 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-400',
    },
    warning: {
      iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 border-amber-200 dark:border-amber-900',
      btn: 'bg-amber-500 hover:bg-amber-600 text-navy-900 focus:ring-amber-400',
    },
    default: {
      iconBg: 'bg-sky-50 dark:bg-sky-950/40 text-sky-600 border-sky-200 dark:border-sky-900',
      btn: 'bg-navy-900 hover:bg-navy-800 text-white focus:ring-navy-700',
    },
  };

  const currentStyle = severityStyles[effectiveSeverity] || severityStyles.danger;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3.5">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${currentStyle.iconBg}`}>
            {effectiveSeverity === 'danger' ? (
              <AlertTriangle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
          </div>
          <div className="space-y-1">
            <div className="text-sm text-content font-medium leading-relaxed">
              {message}
            </div>
            {explanation && (
              <div className="text-xs text-amber-600 dark:text-amber-400 font-semibold bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg border border-amber-200 dark:border-amber-900">
                {explanation}
              </div>
            )}
          </div>
        </div>

        {requireInput && (
          <div className="space-y-1.5 pt-2">
            <label className="block text-xs font-semibold text-content">
              {inputPrompt}
            </label>
            <input
              type="text"
              value={typedConfirmation}
              onChange={(e) => setTypedConfirmation(e.target.value)}
              placeholder={requireInput}
              disabled={loading}
              className="w-full px-3 py-2 border border-border bg-surface dark:bg-slate-800 text-content rounded-xl text-sm font-mono focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!isConfirmed || loading}
            className={`px-4 py-2 text-sm font-semibold rounded-xl flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${currentStyle.btn}`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
