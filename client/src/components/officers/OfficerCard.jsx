import { StatusBadge } from '../StatusBadge';
import { formatINR } from '../../utils/format';
import { Award, MapPin, Edit2, Check, X, FileCheck2, Trash2 } from 'lucide-react';

export function OfficerCard({
  officer,
  isSelf,
  isEditingZone,
  editingZoneValue,
  setEditingZoneValue,
  savingZone,
  onStartEditZone,
  onSaveZone,
  onCancelEditZone,
  onPromptDelete,
}) {
  const hasViolations = (officer.violations_count || 0) > 0;

  return (
    <div className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs p-5 space-y-4 hover:shadow-md transition flex flex-col justify-between">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-11 h-11 rounded-xl bg-navy-900 dark:bg-amber-400 text-amber-400 dark:text-navy-900 font-bold flex items-center justify-center text-sm shadow-xs shrink-0">
              {officer.name ? officer.name.slice(0, 2).toUpperCase() : 'OF'}
            </div>
            <div className="truncate">
              <h3 className="font-bold text-content text-sm truncate">{officer.name}</h3>
              <p className="text-xs font-mono text-content-muted">@{officer.username}</p>
            </div>
          </div>

          <StatusBadge
            status={officer.role === 'admin' ? 'admin' : 'officer'}
            label={officer.role === 'admin' ? 'Admin' : 'Officer'}
          />
        </div>

        <div className="space-y-2 text-xs text-content-muted pt-1">
          <div className="flex items-center gap-2">
            <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>
              Badge:{' '}
              <strong className="font-mono text-content">{officer.badge_no || 'Unassigned'}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
            <div className="flex-1 flex items-center justify-between">
              {isEditingZone ? (
                <div className="flex items-center gap-1.5 w-full">
                  <input
                    type="text"
                    aria-label="Edit patrol zone"
                    value={editingZoneValue}
                    onChange={(e) => setEditingZoneValue(e.target.value)}
                    placeholder="Enter zone name"
                    className="px-2 py-0.5 text-xs rounded border border-border bg-surface dark:bg-slate-800 text-content w-full focus:outline-none focus:ring-1 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => onSaveZone(officer.id)}
                    disabled={savingZone}
                    className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                    aria-label="Save patrol zone"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={onCancelEditZone}
                    className="p-1 text-content-muted hover:bg-slate-100 rounded"
                    aria-label="Cancel zone edit"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between w-full">
                  <span>
                    Zone:{' '}
                    <span className="font-medium text-content">
                      {officer.zone || 'General Sector'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onStartEditZone(officer)}
                    className="p-1 text-content-muted hover:text-content rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                    aria-label={`Edit zone for ${officer.name}`}
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-content-muted">
          <FileCheck2 className="w-3.5 h-3.5 text-emerald-500" />
          <span className="font-semibold text-content">
            {officer.violations_count || 0} citations
          </span>
          {officer.total_collected !== undefined && (
            <span className="text-[11px]">({formatINR(officer.total_collected || 0)})</span>
          )}
        </div>

        {!isSelf && (
          <button
            type="button"
            onClick={() => onPromptDelete(officer)}
            className="text-content-muted hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
            title={hasViolations ? 'Officer has citations logged' : 'Delete officer account'}
            aria-label={`Delete ${officer.name}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
