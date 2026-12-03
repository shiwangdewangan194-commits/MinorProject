import { useState } from 'react';
import { vehiclesApi } from '../api/vehicles';
import { validateAndFormatPlate } from '../utils/plate';
import { Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export function PlateInput({
  value,
  onChange,
  onBlur,
  error,
  disabled = false,
  checkDuplicate = true,
  currentVehicleId = null,
}) {
  const [duplicateChecking, setDuplicateChecking] = useState(false);
  const [duplicateError, setDuplicateError] = useState(null);

  const handleInputChange = (e) => {
    const raw = e.target.value.toUpperCase();
    setDuplicateError(null);
    onChange(raw);
  };

  const handleInputBlur = async (e) => {
    const raw = e.target.value.trim().toUpperCase();
    if (!raw) {
      if (onBlur) onBlur(e);
      return;
    }

    const { valid, formatted } = validateAndFormatPlate(raw);
    if (valid) {
      onChange(formatted);
    }

    if (checkDuplicate && valid) {
      setDuplicateChecking(true);
      setDuplicateError(null);
      try {
        const res = await vehiclesApi.list({ q: formatted, pageSize: 5 });
        const existing = res.items.find((v) => v.plate_no === formatted);
        if (existing && existing.id !== currentVehicleId) {
          setDuplicateError('This vehicle is already registered in the system.');
        }
      } catch (_err) {
        // If query fails or degraded, suppress check error
      } finally {
        setDuplicateChecking(false);
      }
    }

    if (onBlur) onBlur(e);
  };

  const displayError = error || duplicateError;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor="plate_no"
        className="block text-xs font-semibold uppercase tracking-wider text-slate-700"
      >
        Plate Number <span className="text-rose-600">*</span>
      </label>
      <div className="relative">
        <input
          id="plate_no"
          name="plate_no"
          type="text"
          value={value}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          disabled={disabled}
          placeholder="e.g. KA-01-AB-1234"
          autoCapitalize="characters"
          className={`w-full px-3.5 py-2.5 font-mono text-sm uppercase tracking-wide bg-white border rounded-xl transition focus:outline-none focus:ring-2 focus:ring-amber-400 focus:border-amber-400 ${
            displayError
              ? 'border-rose-500 bg-rose-50/20'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        />
        <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-slate-400">
          {duplicateChecking ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
          ) : duplicateError ? (
            <AlertCircle className="w-4 h-4 text-rose-500" />
          ) : value && !displayError ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          ) : null}
        </div>
      </div>

      {displayError ? (
        <p className="text-xs text-rose-600 font-medium mt-1 flex items-center gap-1">
          {displayError}
        </p>
      ) : (
        <p className="text-xs text-slate-500 mt-1">
          Format: State code, RTO, series, number (e.g. KA-01-AB-1234)
        </p>
      )}
    </div>
  );
}
