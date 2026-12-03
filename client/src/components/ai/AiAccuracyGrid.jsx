import { BarChart2 } from 'lucide-react';

const FEATURE_LABELS = {
  plate_read: 'Plate Reader (OCR)',
  suggest: 'Violation Suggestion',
  summary: 'Dashboard Summary',
  chat: 'AI Copilot Chat',
};

export function AiAccuracyGrid({ metrics }) {
  return (
    <section aria-labelledby="ai-accuracy-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="ai-accuracy-heading"
          className="text-sm font-bold uppercase tracking-wider text-content flex items-center gap-2"
        >
          <BarChart2 className="w-4 h-4 text-violet-500" />
          <span>AI Accuracy &amp; Officer Feedback</span>
        </h2>
        <p className="text-xs text-slate-700 dark:text-slate-300">
          Note: Small sample sizes (&lt; 20 events) are unreliable.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {['plate_read', 'suggest', 'summary', 'chat'].map((feat) => {
          const m = metrics?.[feat] || {
            total: 0,
            accepted: 0,
            rejected: 0,
            edited: 0,
            acceptanceRate: '0.00',
            avgConfidence: '0.00',
          };
          return (
            <div
              key={feat}
              className="p-4 rounded-2xl bg-surface dark:bg-surface-card border border-border shadow-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-content-muted">
                  {FEATURE_LABELS[feat]}
                </span>
                <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  {m.acceptanceRate}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-xs text-content">
                <span>
                  Total: <strong>{m.total}</strong>
                </span>
                <span>
                  Avg Conf: <strong>{m.avgConfidence}</strong>
                </span>
                <span>
                  Accepted: <strong>{m.accepted}</strong>
                </span>
                <span>
                  Edited: <strong>{m.edited}</strong>
                </span>
                <span>
                  Rejected: <strong>{m.rejected}</strong>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
