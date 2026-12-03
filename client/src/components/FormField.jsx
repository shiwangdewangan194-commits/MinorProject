import { useId } from 'react';

export function FormField({
  label,
  id,
  name,
  type = 'text',
  value,
  onChange,
  onBlur,
  error,
  helper,
  required = false,
  disabled = false,
  placeholder,
  maxLength,
  rows = 3,
  children,
  className = '',
  inputClassName = '',
  inputMode,
  autoComplete,
}) {
  const generatedId = useId();
  const fieldId = id || name || generatedId;
  const errorId = `${fieldId}-error`;
  const helperId = `${fieldId}-helper`;
  const describedBy = error ? errorId : helper ? helperId : undefined;

  const baseControlClasses = `w-full px-3.5 py-2.5 bg-surface dark:bg-slate-800 border rounded-xl text-sm text-content transition focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-content-muted ${
    error
      ? 'border-rose-500 bg-rose-50/20 dark:bg-rose-950/20'
      : 'border-border hover:border-slate-300 dark:hover:border-slate-600'
  } ${inputClassName}`;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={fieldId}
          className="block text-xs font-bold uppercase tracking-wider text-content"
        >
          {label}{' '}
          {required && (
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      {children ? (
        children
      ) : type === 'textarea' ? (
        <textarea
          id={fieldId}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          rows={rows}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${baseControlClasses} resize-none`}
        />
      ) : (
        <input
          id={fieldId}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          inputMode={inputMode}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={baseControlClasses}
        />
      )}

      {error ? (
        <p
          id={errorId}
          className="text-xs text-rose-600 dark:text-rose-400 font-medium mt-1"
          role="alert"
        >
          {error}
        </p>
      ) : helper ? (
        <p id={helperId} className="text-xs text-content-muted mt-1">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
