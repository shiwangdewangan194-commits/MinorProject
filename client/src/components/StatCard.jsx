import { motion } from 'framer-motion';
import { useCountUp } from '../hooks/useCountUp';
import { formatINR } from '../utils/format';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cardHover } from '../utils/motion';

export function StatCard({
  title,
  value,
  isCurrency = false,
  icon: Icon,
  trend = null, // e.g. { percent: 12, label: 'vs last 7 days', positive: true }
  accentColor = 'amber', // amber, emerald, rose, sky, violet
  subtitle,
}) {
  const animatedNumber = useCountUp(typeof value === 'number' ? value : 0, 400);
  const displayValue = isCurrency
    ? formatINR(animatedNumber)
    : animatedNumber.toLocaleString('en-IN');

  const accentStyles = {
    amber: 'bg-amber-50 dark:bg-amber-950/40 text-amber-500 border-amber-200 dark:border-amber-800',
    emerald:
      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-500 border-emerald-200 dark:border-emerald-800',
    rose: 'bg-rose-50 dark:bg-rose-950/40 text-rose-500 border-rose-200 dark:border-rose-800',
    sky: 'bg-sky-50 dark:bg-sky-950/40 text-sky-500 border-sky-200 dark:border-sky-800',
    violet:
      'bg-violet-50 dark:bg-violet-950/40 text-violet-500 border-violet-200 dark:border-violet-800',
  };

  return (
    <motion.div
      whileHover={cardHover}
      className="bg-white dark:bg-surface-card rounded-2xl p-5 sm:p-6 border border-border shadow-sm flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs sm:text-sm font-medium text-content-muted">{title}</span>
          <div className="text-2xl sm:text-3xl font-bold tracking-tight text-content mt-1.5 tabular-nums">
            {displayValue}
          </div>
          {subtitle && <p className="text-xs text-content-muted mt-1">{subtitle}</p>}
        </div>
        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${accentStyles[accentColor] || accentStyles.amber}`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-4 pt-3 border-t border-border flex items-center gap-2 text-xs">
          <span
            className={`flex items-center gap-1 font-semibold ${
              trend.positive
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {trend.positive ? (
              <TrendingUp className="w-3.5 h-3.5" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5" />
            )}
            {Math.abs(trend.percent)}%
          </span>
          <span className="text-content-muted">{trend.label || 'vs last week'}</span>
        </div>
      )}
    </motion.div>
  );
}
