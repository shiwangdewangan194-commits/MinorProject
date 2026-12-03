import { useEffect, useState } from 'react';
import { aiApi } from '../../api/ai';
import { openAiCopilot } from './AiChatbotWidget';
import { ShieldAlert, Sparkles, MessageSquare } from 'lucide-react';

const LEVEL_STYLES = {
  Critical: {
    badge:
      'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 border-rose-300 dark:border-rose-800',
    bar: 'bg-rose-500',
  },
  High: {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    bar: 'bg-amber-500',
  },
  Moderate: {
    badge:
      'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200 border-sky-300 dark:border-sky-800',
    bar: 'bg-sky-500',
  },
  Low: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800',
    bar: 'bg-emerald-500',
  },
};

export function VehicleRiskCard({ vehicleId, plateNo }) {
  const [risk, setRisk] = useState(null);

  useEffect(() => {
    if (!vehicleId) return undefined;
    const controller = new AbortController();
    aiApi
      .getVehicleRisk(vehicleId, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) setRisk(res);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRisk(null);
      });
    return () => controller.abort();
  }, [vehicleId]);

  if (!risk) return null;

  const style = LEVEL_STYLES[risk.level] || LEVEL_STYLES.Low;

  return (
    <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-50/70 via-white to-sky-50/60 dark:from-navy-900 dark:via-surface-card dark:to-slate-900 border border-amber-200/80 dark:border-amber-800/40 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-content flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>AI Vehicle Risk Profile</span>
            </h2>
            <p className="text-xs text-content-muted">
              Automated enforcement risk scoring for {plateNo || risk.plateNo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-xl font-mono font-bold text-content">{risk.score}</span>
            <span className="text-xs text-content-muted">/100</span>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${style.badge}`}>
            {risk.level} Risk
          </span>
        </div>
      </div>

      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
          style={{ width: `${risk.score}%` }}
        />
      </div>

      {risk.explanation && (
        <p className="text-xs text-content-muted leading-relaxed">{risk.explanation}</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="space-y-1.5">
          <p className="font-bold uppercase tracking-wider text-content-muted text-[11px]">
            Risk Factors
          </p>
          <ul className="list-disc list-inside space-y-1 text-content">
            {(risk.factors || []).map((f, idx) => (
              <li key={idx}>{f}</li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 flex flex-col justify-between bg-white/70 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-border">
          <div>
            <p className="font-bold uppercase tracking-wider text-content-muted text-[11px]">
              AI Recommendation
            </p>
            <p className="text-content mt-1 leading-relaxed">{risk.recommendation}</p>
          </div>
          <button
            type="button"
            onClick={() => openAiCopilot(`Check ${plateNo || risk.plateNo}`)}
            className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-900 text-xs font-bold hover:opacity-90 transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask AI Copilot</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border text-[11px] text-content-muted">
        <span>
          {risk.disclaimer ||
            'Administrative risk indicator based on historical enforcement records, not proof of wrongdoing.'}
        </span>
        {risk.calculatedAt && (
          <span className="font-mono">
            Last updated: {new Date(risk.calculatedAt).toLocaleString()}
          </span>
        )}
      </div>
    </div>
  );
}
