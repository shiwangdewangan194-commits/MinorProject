import { formatINR } from '../../utils/format';
import { Loader2 } from 'lucide-react';

export function ViolationSuggestionBox({
  showSuggestBox,
  suggestDesc,
  setSuggestDesc,
  suggesting,
  suggestResult,
  suggestError,
  onSuggest,
  onUseSuggestion,
  onIgnoreSuggestion,
}) {
  if (!showSuggestBox) return null;

  return (
    <div
      aria-live="polite"
      className="p-3.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-200 dark:border-violet-800 space-y-2.5"
    >
      <label htmlFor="ai-suggest-desc" className="block text-xs font-semibold text-content">
        Describe what happened (3–300 chars):
      </label>
      <textarea
        id="ai-suggest-desc"
        value={suggestDesc}
        onChange={(e) => setSuggestDesc(e.target.value.slice(0, 300))}
        placeholder="e.g. Rider on black bike crossed red light without wearing a helmet..."
        rows={2}
        className="w-full px-3 py-2 text-xs bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-violet-400 resize-none"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-content-muted">{suggestDesc.length}/300</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onIgnoreSuggestion}
            className="px-2.5 py-1 text-xs font-medium text-content-muted hover:text-content"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onSuggest}
            disabled={suggesting}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-bold disabled:opacity-50"
          >
            {suggesting && <Loader2 className="w-3 h-3 animate-spin" />}
            <span>Get Suggestion</span>
          </button>
        </div>
      </div>

      {suggestError && (
        <div className="text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
          <span>{suggestError}</span>
          <button type="button" onClick={onSuggest} className="font-bold underline shrink-0">
            Retry
          </button>
        </div>
      )}

      {suggestResult && (
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-border space-y-2 text-xs">
          {suggestResult.violationType ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-content">
                  Suggested: {suggestResult.violationType}
                  {suggestResult.source && (
                    <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-violet-100 dark:bg-violet-900/50 text-violet-800 dark:text-violet-200">
                      {suggestResult.source === 'gemini' ? 'Gemini AI' : 'Demo Mode'}
                    </span>
                  )}
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatINR(suggestResult.fineAmount)}
                </span>
              </div>
              <p className="text-content-muted">{suggestResult.reason}</p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onUseSuggestion}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs"
                >
                  Use this
                </button>
                <button
                  type="button"
                  onClick={onIgnoreSuggestion}
                  className="px-3 py-1 bg-slate-200 dark:bg-slate-700 text-content rounded-lg font-semibold text-xs"
                >
                  Ignore
                </button>
              </div>
            </>
          ) : (
            <p className="text-amber-700 dark:text-amber-300 font-medium">
              {suggestResult.reason || 'No matching violation type'}
            </p>
          )}
          <p className="text-[11px] text-slate-700 dark:text-slate-300 pt-1 border-t border-border">
            AI suggestions can be wrong. Confirm the violation before saving.
          </p>
        </div>
      )}
    </div>
  );
}
