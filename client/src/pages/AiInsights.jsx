import { useState, useEffect } from 'react';
import { aiApi } from '../api/ai';
import { getApiErrorMessage } from '../api/http';
import { Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { AiAccuracyGrid } from '../components/ai/AiAccuracyGrid';
import { AnomalyFlagList } from '../components/ai/AnomalyFlagList';
import { openAiCopilot } from '../components/ai/AiChatbotWidget';
import { Sparkles, RefreshCw, Info, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

export function AiInsights() {
  const [data, setData] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState({ refresh: false, seq: 0 });

  useEffect(() => {
    const controller = new AbortController();

    if (reloadNonce.refresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    Promise.all([
      aiApi.getInsights({ refresh: reloadNonce.refresh, days }, { signal: controller.signal }),
      aiApi.getMetrics({ signal: controller.signal }).catch(() => null),
    ])
      .then(([insightsRes, metricsRes]) => {
        if (controller.signal.aborted) return;
        setData(insightsRes);
        if (metricsRes) setMetrics(metricsRes);
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.isCancelled) return;
        const msg = getApiErrorMessage(err, 'Failed to compute statistical insights.');
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => controller.abort();
  }, [days, reloadNonce]);

  const triggerReload = (forceRefresh = true) => {
    setReloadNonce((prev) => ({ refresh: forceRefresh, seq: prev.seq + 1 }));
  };

  const flags = data?.flags || [];
  const notes = data?.notes || [];

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500 shrink-0" />
            <span>AI &amp; Statistical Insights</span>
          </h1>
          <p className="text-sm text-content-muted mt-1">
            AI accuracy telemetry and statistical anomaly detection across fleet spikes, officer
            patterns, and unpaid zones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="insights-period-select"
            className="text-xs font-semibold text-content-muted"
          >
            Period:
          </label>
          <select
            id="insights-period-select"
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value));
              setReloadNonce((prev) => ({ refresh: false, seq: prev.seq + 1 }));
            }}
            className="px-3 py-2 text-xs font-semibold bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>

          <button
            type="button"
            onClick={() => triggerReload(true)}
            disabled={loading || refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 bg-navy-900 hover:bg-navy-800 dark:bg-amber-400 dark:hover:bg-amber-500 text-white dark:text-navy-900 rounded-xl font-bold text-xs shadow-sm transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Re-run Analysis'}</span>
          </button>

          <button
            type="button"
            onClick={() => openAiCopilot('Any AI anomalies or risks?')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl font-bold text-xs shadow-sm transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Ask AI Copilot</span>
          </button>
        </div>
      </div>

      <AiAccuracyGrid metrics={metrics} />

      <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-900 flex items-start gap-3">
        <Info className="w-5 h-5 text-sky-700 dark:text-sky-300 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-sky-950 dark:text-sky-100">
          <p className="font-semibold">
            These are statistical signals to help supervision, not findings of wrongdoing.
          </p>
          {data?.generatedAt && (
            <p className="text-xs text-sky-800 dark:text-sky-200 mt-1">
              Last computed ({data.days || days}d window):{' '}
              {new Date(data.generatedAt).toLocaleString()} {data.cached ? '(cached)' : ''}
            </p>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : error ? (
        <ErrorState
          title="Unable to compute statistical insights"
          message={error}
          onRetry={() => triggerReload(true)}
          retryLabel="Retry Analysis"
        />
      ) : flags.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No unusual patterns found in the selected period."
          description="All monitored vehicles, officer daily counts, and zone collection rates are within expected statistical thresholds."
        />
      ) : (
        <AnomalyFlagList flags={flags} notes={notes} />
      )}
    </div>
  );
}
