import { motion } from 'framer-motion';
import { useCountUp } from '../hooks/useCountUp';
import { formatINR } from '../utils/format';
import { cardHover } from '../utils/motion';

export function KpiCard({
  title,
  value,
  isCurrency = false,
  subtext,
  icon: Icon,
  variant = 'sky', // sky, amber, emerald, rose
}) {
  const animatedNumber = useCountUp(value, 500);

  const variantStyles = {
    sky: {
      bg: 'bg-sky-50',
      text: 'text-sky-600',
      border: 'border-sky-100',
    },
    amber: {
      bg: 'bg-amber-50',
      text: 'text-amber-600',
      border: 'border-amber-100',
    },
    emerald: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-600',
      border: 'border-emerald-100',
    },
    rose: {
      bg: 'bg-rose-50',
      text: 'text-rose-600',
      border: 'border-rose-100',
    },
  };

  const style = variantStyles[variant] || variantStyles.sky;

  return (
    <motion.div
      whileHover={cardHover}
      className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between transition-shadow hover:shadow-md"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
          {title}
        </span>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${style.bg} ${style.text} ${style.border}`}>
          {Icon && <Icon className="w-5 h-5" />}
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-2xl sm:text-3xl font-bold text-navy-900 tracking-tight tabular-nums">
          {isCurrency ? formatINR(animatedNumber) : animatedNumber.toLocaleString('en-IN')}
        </div>
        {subtext && <p className="text-xs text-slate-500 font-medium">{subtext}</p>}
      </div>
    </motion.div>
  );
}
