import { useId } from 'react';
import { formatINR } from '../../utils/format';
import { PlateScannerField } from './PlateScannerField';
import { ViolationSuggestionBox } from './ViolationSuggestionBox';
import { MapPin, Plus, Loader2, Sparkles } from 'lucide-react';

const COMMON_LOCATIONS = [
  'Ring Road Jn 4, North Zone',
  'Marine Drive Signal, South Zone',
  'Central Bus Station Corridor',
  'Airport Expressway Toll Plaza',
  'Tech Park Junction, East Zone',
  'MG Road Metro Station Signal',
];

export function ViolationRecordForm({
  fines,
  selectedVehicle,
  setSelectedVehicle,
  vehicleQuery,
  comboboxItems,
  searchingVehicles,
  onVehicleSearch,
  violationType,
  onViolationTypeChange,
  location,
  setLocation,
  notes,
  setNotes,
  submitting,
  onSubmit,
  aiStatus,
  scanningPlate,
  platePreviewUrl,
  plateAiResult,
  plateAiError,
  lastPlateFile,
  onPlateFileChange,
  onRetryScan,
  onClearScan,
  unregisteredScannedPlate,
  setUnregisteredScannedPlate,
  showSuggestBox,
  onToggleSuggestBox,
  suggestDesc,
  setSuggestDesc,
  suggesting,
  suggestResult,
  suggestError,
  onSuggest,
  onUseSuggestion,
  onIgnoreSuggestion,
}) {
  const locationId = useId();
  const notesId = useId();

  const activeFineAmount = Array.isArray(fines)
    ? fines.find((f) => (f.violation_type || f.type) === violationType)?.amount || 1500
    : 1500;

  return (
    <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-5 sm:p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-2 pb-3 border-b border-border">
        <Plus className="w-5 h-5 text-amber-500" />
        <h2 className="text-base font-bold text-content">Record New Violation</h2>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        <PlateScannerField
          aiStatus={aiStatus}
          scanningPlate={scanningPlate}
          platePreviewUrl={platePreviewUrl}
          plateAiResult={plateAiResult}
          plateAiError={plateAiError}
          lastPlateFile={lastPlateFile}
          onPlateFileChange={onPlateFileChange}
          onRetryScan={onRetryScan}
          onClearScan={onClearScan}
          comboboxItems={comboboxItems}
          selectedVehicle={selectedVehicle}
          setSelectedVehicle={setSelectedVehicle}
          vehicleQuery={vehicleQuery}
          searchingVehicles={searchingVehicles}
          onVehicleSearch={onVehicleSearch}
          unregisteredScannedPlate={unregisteredScannedPlate}
          setUnregisteredScannedPlate={setUnregisteredScannedPlate}
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="violation-type-select"
              className="block text-xs font-bold text-content uppercase tracking-wider"
            >
              Violation Infraction Type *
            </label>
            <button
              type="button"
              onClick={onToggleSuggestBox}
              disabled={!aiStatus.enabled}
              title={
                !aiStatus.enabled
                  ? aiStatus.message ||
                    'AI assistance is not configured. You can still enter details manually.'
                  : 'Get AI violation suggestion'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border border-violet-400 dark:border-violet-600 bg-violet-100 dark:bg-violet-950/70 text-violet-900 dark:text-violet-200 hover:bg-violet-200 dark:hover:bg-violet-900/70 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Suggest with AI</span>
            </button>
          </div>

          <ViolationSuggestionBox
            showSuggestBox={showSuggestBox}
            suggestDesc={suggestDesc}
            setSuggestDesc={setSuggestDesc}
            suggesting={suggesting}
            suggestResult={suggestResult}
            suggestError={suggestError}
            onSuggest={onSuggest}
            onUseSuggestion={onUseSuggestion}
            onIgnoreSuggestion={onIgnoreSuggestion}
          />

          <select
            id="violation-type-select"
            value={violationType}
            onChange={(e) => onViolationTypeChange(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
          >
            {Array.isArray(fines) &&
              fines.map((f) => {
                const vType = f.violation_type || f.type;
                return (
                  <option key={f.id} value={vType}>
                    {vType} — {formatINR(f.amount)}
                  </option>
                );
              })}
          </select>
        </div>

        <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-border rounded-2xl flex items-center justify-between">
          <span className="text-xs text-content-muted font-medium">Server Computed Fine:</span>
          <span className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400">
            {formatINR(activeFineAmount)}
          </span>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor={locationId}
            className="block text-xs font-bold text-content uppercase tracking-wider"
          >
            Infraction Location *
          </label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              id={locationId}
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Ring Road Junction 4"
              required
              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {COMMON_LOCATIONS.map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocation(loc)}
                className="px-2 py-0.5 rounded-lg text-[10px] bg-slate-100 dark:bg-slate-800 text-content-muted hover:text-content hover:bg-slate-200 transition"
              >
                {loc.split(',')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor={notesId}
            className="block text-xs font-bold text-content uppercase tracking-wider"
          >
            Officer Field Notes (Optional)
          </label>
          <textarea
            id={notesId}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional context or vehicle condition notes..."
            rows={2}
            className="w-full px-3.5 py-2 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !selectedVehicle || !location.trim()}
          className="w-full py-3 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Issue Violation &amp; Generate Challan</span>
        </button>
      </form>
    </div>
  );
}
