import { formatINR } from '../utils/format';
import { ShieldCheck, Info } from 'lucide-react';

const FINES_MAP = {
  'Over Speeding': 1500,
  'No Seatbelt': 800,
  'Drunk Driving': 5000,
  'Wrong Parking': 300,
  'Signal Jump': 1000,
  'No Helmet': 500,
};

export function FinePreview({ violationType }) {
  const amount = violationType ? FINES_MAP[violationType] || 0 : 0;

  if (!violationType || !amount) {
    return (
      <div className="flex items-center gap-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
        <Info className="w-4 h-4 shrink-0 text-slate-400" />
        <span>Select a violation category above to inspect the statutory penalty fine.</span>
      </div>
    );
  }

  return (
    <div
      data-testid="fine-preview"
      className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-1 text-navy-900"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-amber-600" />
          Calculated Fine
        </span>
        <span className="text-lg font-bold font-mono text-navy-900 tabular-nums">
          {formatINR(amount)}
        </span>
      </div>
      <p className="text-xs text-slate-600">
        Fine: {formatINR(amount)} · a challan will be created automatically in this transaction.
      </p>
    </div>
  );
}
