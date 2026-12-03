import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Combobox } from '../Combobox';
import { Camera, Loader2, RefreshCw, X } from 'lucide-react';

export function PlateScannerField({
  aiStatus,
  scanningPlate,
  platePreviewUrl,
  plateAiResult,
  plateAiError,
  lastPlateFile,
  onPlateFileChange,
  onRetryScan,
  onClearScan,
  comboboxItems,
  selectedVehicle,
  setSelectedVehicle,
  vehicleQuery,
  searchingVehicles,
  onVehicleSearch,
  unregisteredScannedPlate,
  setUnregisteredScannedPlate,
}) {
  const fileInputRef = useRef(null);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="block text-xs font-bold text-content uppercase tracking-wider">
          Target Vehicle (Plate or Owner) *
        </span>
        <div>
          <input
            ref={fileInputRef}
            id="plate-photo-input"
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Scan plate from photo"
            disabled={!aiStatus.enabled || scanningPlate}
            onChange={onPlateFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!aiStatus.enabled || scanningPlate}
            title={
              !aiStatus.enabled
                ? aiStatus.message ||
                  'AI assistance is not configured. You can still enter details manually.'
                : 'Scan license plate from photo'
            }
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-amber-400 dark:border-amber-600 bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-900/70 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {scanningPlate ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Camera className="w-3.5 h-3.5" />
            )}
            <span>{scanningPlate ? 'Scanning...' : 'Scan plate from photo'}</span>
          </button>
        </div>
      </div>

      {!aiStatus.enabled && (
        <p className="text-[11px] text-content-muted">
          {aiStatus.message ||
            'AI assistance is not configured. You can still enter details manually.'}
        </p>
      )}

      {(platePreviewUrl || plateAiResult || plateAiError) && (
        <div
          aria-live="polite"
          className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-border flex items-start gap-3"
        >
          {platePreviewUrl && (
            <img
              src={platePreviewUrl}
              alt="Scanned plate preview"
              className="w-16 h-12 object-cover rounded-lg border border-border shrink-0"
            />
          )}
          <div className="flex-1 min-w-0 space-y-1 text-xs">
            {scanningPlate && (
              <p className="text-content-muted flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Reading license plate...</span>
              </p>
            )}

            {!scanningPlate && plateAiResult?.plate && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-content text-sm">
                  {plateAiResult.plate}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                  AI read, please verify ({Math.round((plateAiResult.confidence || 0) * 100)}%)
                </span>
                {plateAiResult.source && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-content-muted">
                    {plateAiResult.source === 'local-ocr'
                      ? 'Local OCR'
                      : plateAiResult.source === 'gemini'
                        ? 'Gemini Vision'
                        : 'Demo Mode'}
                  </span>
                )}
              </div>
            )}

            {!scanningPlate && plateAiResult && !plateAiResult.plate && (
              <p className="text-amber-700 dark:text-amber-300 font-medium">
                {plateAiResult.reason || 'Could not read plate clearly. Please type it manually.'}
              </p>
            )}

            {!scanningPlate && plateAiError && (
              <div className="flex items-center justify-between gap-2 text-rose-600 dark:text-rose-400">
                <span>{plateAiError}</span>
                {lastPlateFile && (
                  <button
                    type="button"
                    onClick={() => onRetryScan(lastPlateFile)}
                    className="inline-flex items-center gap-1 font-bold underline shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label="Clear plate scan"
            onClick={onClearScan}
            className="p-1 text-slate-400 hover:text-content"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Combobox
        items={comboboxItems}
        value={selectedVehicle?.id || ''}
        onChange={(_val, item) => {
          setSelectedVehicle(item.raw);
          setUnregisteredScannedPlate('');
        }}
        placeholder="Type plate number (e.g. KA-01)..."
        loading={searchingVehicles}
        onSearch={onVehicleSearch}
        externalQuery={vehicleQuery}
      />

      {!selectedVehicle &&
        (unregisteredScannedPlate ||
          (vehicleQuery.length >= 3 && comboboxItems.length === 0 && !searchingVehicles)) && (
          <div className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center justify-between gap-2">
            <span>Vehicle {unregisteredScannedPlate || vehicleQuery} is not registered.</span>
            <Link to="/vehicles" className="font-bold underline shrink-0">
              Register vehicle
            </Link>
          </div>
        )}

      {selectedVehicle && (
        <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-2xl flex items-center justify-between text-xs">
          <div>
            <span className="font-mono font-bold text-content block text-sm">
              {selectedVehicle.plate_no}
            </span>
            <span className="text-content-muted">
              {selectedVehicle.owner_name} • {selectedVehicle.vehicle_type}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedVehicle(null)}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Change
          </button>
        </div>
      )}
    </div>
  );
}
