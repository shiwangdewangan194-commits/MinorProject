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
  children,
  className = '',
  inputMode,
  autoComplete,
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id || name} className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
          {label} {required && <span className="text-rose-600">*</span>}
        </label>
      )}

      {children ? (
        children
      ) : type === 'textarea' ? (
        <textarea
          id={id || name}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          rows={3}
          className={`w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm text-navy-900 transition focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 disabled:bg-slate-50 disabled:text-slate-400 ${
            error ? 'border-rose-500 bg-rose-50/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        />
      ) : (
        <input
          id={id || name}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          disabled={disabled}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={`w-full px-3.5 py-2.5 bg-white border rounded-xl text-sm text-navy-900 transition focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 disabled:bg-slate-50 disabled:text-slate-400 ${
            error ? 'border-rose-500 bg-rose-50/20' : 'border-slate-200 hover:border-slate-300'
          }`}
        />
      )}

      {error ? (
        <p className="text-xs text-rose-600 font-medium flex items-center gap-1 mt-1" role="alert">
          {error}
        </p>
      ) : helper ? (
        <p className="text-xs text-slate-500 mt-1">{helper}</p>
      ) : null}
    </div>
  );
}
