import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Pagination({
  page = 1,
  totalPages,
  total = 0,
  pageSize = 20,
  onPageChange,
  onPageSizeChange,
}) {
  const calcTotalPages = totalPages || Math.ceil(total / pageSize) || 1;
  const startIdx = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-white dark:bg-surface-card text-xs text-content-muted">
      <div>
        Showing <span className="font-semibold text-content">{startIdx}</span> to{' '}
        <span className="font-semibold text-content">{endIdx}</span> of{' '}
        <span className="font-semibold text-content">{total}</span> entries
      </div>

      <div className="flex items-center gap-3">
        {onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="bg-surface dark:bg-slate-800 border border-border rounded-lg px-2 py-1 text-content font-medium focus:ring-2 focus:ring-amber-400"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="p-1.5 rounded-lg border border-border bg-surface dark:bg-slate-800 text-content disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-medium text-content">
            {page} / {Math.max(1, calcTotalPages)}
          </span>
          <button
            type="button"
            disabled={page >= calcTotalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="p-1.5 rounded-lg border border-border bg-surface dark:bg-slate-800 text-content disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
