import { formatINR } from '../../utils/format';
import { Loader2 } from 'lucide-react';

export function ChallanBulkBar({ selectedCount, totalAmount, bulkPaying, onClear, onBulkPay }) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-8 z-40 bg-navy-900 text-white rounded-2xl p-4 shadow-2xl border border-navy-700 flex flex-wrap items-center justify-between gap-4">
      <div>
        <span className="text-xs text-slate-400 block">Bulk Settlement</span>
        <div className="text-sm font-bold text-white">
          {selectedCount} challan(s) selected •{' '}
          <span className="text-amber-400 font-mono">{formatINR(totalAmount)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onClear}
          className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-xl"
        >
          Deselect All
        </button>
        <button
          type="button"
          onClick={onBulkPay}
          disabled={bulkPaying}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 transition disabled:opacity-50"
        >
          {bulkPaying && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Collect {formatINR(totalAmount)}</span>
        </button>
      </div>
    </div>
  );
}
