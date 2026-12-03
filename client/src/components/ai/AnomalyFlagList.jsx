import { Link } from 'react-router-dom';
import { formatINR } from '../../utils/format';
import { AlertTriangle, ShieldAlert, Info, Car, UserCheck, MapPin, ArrowRight } from 'lucide-react';

const SEVERITY_META = {
  high: {
    label: 'High Priority Signals',
    badgeClass:
      'bg-rose-100 text-rose-900 dark:bg-rose-950/70 dark:text-rose-200 border-rose-300 dark:border-rose-800',
    borderClass: 'border-l-4 border-l-rose-500',
    icon: ShieldAlert,
    iconColor: 'text-rose-500',
  },
  medium: {
    label: 'Medium Priority Signals',
    badgeClass:
      'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200 border-amber-300 dark:border-amber-800',
    borderClass: 'border-l-4 border-l-amber-500',
    icon: AlertTriangle,
    iconColor: 'text-amber-500',
  },
  low: {
    label: 'Low Priority Signals',
    badgeClass:
      'bg-sky-100 text-sky-900 dark:bg-sky-950/70 dark:text-sky-200 border-sky-300 dark:border-sky-800',
    borderClass: 'border-l-4 border-l-sky-500',
    icon: Info,
    iconColor: 'text-sky-500',
  },
};

function EntityLink({ entity }) {
  if (!entity) return null;
  if (entity.kind === 'vehicle' && entity.id) {
    return (
      <Link
        to={`/vehicles/${entity.id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
      >
        <Car className="w-3.5 h-3.5" />
        <span>Inspect Vehicle ({entity.label})</span>
        <ArrowRight className="w-3 h-3" />
      </Link>
    );
  }
  if (entity.kind === 'officer') {
    return (
      <Link
        to="/officers"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
      >
        <UserCheck className="w-3.5 h-3.5" />
        <span>View Officers ({entity.label})</span>
        <ArrowRight className="w-3 h-3" />
      </Link>
    );
  }
  return (
    <Link
      to="/challans"
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:underline"
    >
      <MapPin className="w-3.5 h-3.5" />
      <span>Review Challans ({entity.label})</span>
      <ArrowRight className="w-3 h-3" />
    </Link>
  );
}

export function AnomalyFlagList({ flags = [], notes = [] }) {
  const grouped = {
    high: flags.filter((f) => f.severity === 'high'),
    medium: flags.filter((f) => f.severity === 'medium'),
    low: flags.filter((f) => f.severity === 'low'),
  };

  return (
    <div className="space-y-6">
      <div className="space-y-6">
        {['high', 'medium', 'low'].map((sev) => {
          const list = grouped[sev];
          if (!list || list.length === 0) return null;
          const meta = SEVERITY_META[sev];
          const Icon = meta.icon;

          return (
            <section key={sev} className="space-y-3">
              <div className="flex items-center gap-2">
                <Icon className={`w-4 h-4 ${meta.iconColor}`} />
                <h2 className="text-sm font-bold uppercase tracking-wider text-content">
                  {meta.label} ({list.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {list.map((flag, idx) => (
                  <div
                    key={`${flag.type}-${flag.entity?.id || idx}`}
                    className={`p-5 rounded-2xl bg-surface dark:bg-surface-card border border-border shadow-sm space-y-3 ${meta.borderClass}`}
                  >
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[11px] font-bold uppercase rounded-full border ${meta.badgeClass}`}
                      >
                        {sev} • {flag.type.replace(/_/g, ' ')}
                      </span>
                      <h3 className="text-base font-bold text-content mt-2">
                        {flag.entity?.label || 'Flagged Entity'}
                      </h3>
                    </div>

                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {flag.explanation}
                    </p>

                    {flag.numbers && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {Object.entries(flag.numbers).map(([k, v]) => (
                          <span
                            key={k}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono text-content"
                          >
                            {k}:{' '}
                            <strong>
                              {k.toLowerCase().includes('amount') ? formatINR(v) : String(v)}
                            </strong>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-border flex justify-end">
                      <EntityLink entity={flag.entity} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {notes.length > 0 && (
        <div className="p-4 rounded-2xl bg-surface dark:bg-surface-card border border-border space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-content-muted">
            Rule Evaluation Notes
          </h3>
          <ul className="list-disc list-inside text-xs text-slate-700 dark:text-slate-300 space-y-1">
            {notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
