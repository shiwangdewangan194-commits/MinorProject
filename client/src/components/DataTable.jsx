import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { Pagination } from './Pagination';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

export function DataTable({
  columns,
  data = [],
  loading = false,
  error = null,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your criteria.',
  emptyActionLabel,
  onEmptyAction,
  page = 1,
  pageSize = 20,
  total = 0,
  onPageChange,
  onPageSizeChange,
  sort = null,
  dir = 'desc',
  onSort = null,
  selectable = false,
  selectedIds = [],
  onToggleSelect = null,
  onToggleSelectAll = null,
  renderMobileCard,
  onRowClick = null,
  onRetry = null,
}) {
  if (loading) {
    return (
      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border overflow-hidden p-6 space-y-4 shadow-sm">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    );
  }

  if (error) {
    const errorMsg = typeof error === 'string' ? error : (error?.message || 'An unexpected error occurred while fetching table data.');
    const errorTitle = typeof error === 'object' && error?.title ? error.title : 'Unable to load records';
    return (
      <div className="p-8 text-center bg-white dark:bg-surface-card rounded-2xl border border-rose-200 dark:border-rose-900/50 shadow-sm space-y-3">
        <div className="w-12 h-12 bg-rose-50 dark:bg-rose-950/50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3 font-bold text-lg">
          !
        </div>
        <h3 className="font-bold text-content">{errorTitle}</h3>
        <p className="text-xs text-content-muted mt-1 max-w-sm mx-auto">
          {errorMsg}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-navy-800 text-xs font-semibold rounded-lg text-content transition"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <EmptyState
        icon={emptyIcon}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  const totalPages = Math.ceil(total / pageSize) || 1;
  const allSelected = data.length > 0 && data.every((row) => selectedIds.includes(row.id));

  return (
    <div className="space-y-4">
      {/* Desktop & Tablet Table View */}
      <div className="hidden sm:block bg-white dark:bg-surface-card rounded-2xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto max-w-full">
          <table className="w-full text-left border-collapse text-sm" aria-label="Data Table">
            <thead className="bg-slate-50/80 dark:bg-slate-900/60 border-b border-border sticky top-0 z-10">
              <tr>
                {selectable && (
                  <th className="px-4 py-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={onToggleSelectAll}
                      aria-label="Select all rows"
                      className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 w-4 h-4 cursor-pointer"
                    />
                  </th>
                )}
                {columns.map((col, idx) => {
                  const isSorted = sort === col.accessor;
                  return (
                    <th
                      key={idx}
                      onClick={() => col.sortable && onSort && onSort(col.accessor)}
                      className={`px-4 py-3.5 text-xs font-semibold text-content-muted uppercase tracking-wider ${
                        col.sortable ? 'cursor-pointer select-none hover:text-content' : ''
                      } ${
                        col.align === 'right'
                          ? 'text-right'
                          : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                      } ${col.headerClassName || ''}`}
                    >
                      <div className={`inline-flex items-center gap-1.5 ${col.align === 'right' ? 'justify-end' : ''}`}>
                        <span>{col.header}</span>
                        {col.sortable && (
                          <span className="text-slate-400">
                            {isSorted ? (
                              dir === 'asc' ? (
                                <ArrowUp className="w-3.5 h-3.5 text-amber-500" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-amber-500" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3.5 h-3.5" />
                            )}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((row, rowIdx) => {
                const isSelected = selectedIds.includes(row.id);
                return (
                  <tr
                    key={row.id || rowIdx}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-amber-50/60 dark:bg-amber-950/20'
                        : onRowClick
                        ? 'hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3.5 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleSelect && onToggleSelect(row.id)}
                          aria-label={`Select row ${row.id}`}
                          className="rounded border-slate-300 text-amber-500 focus:ring-amber-400 w-4 h-4 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col, colIdx) => (
                      <td
                        key={colIdx}
                        className={`px-4 py-3.5 text-content whitespace-nowrap ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                        } ${col.cellClassName || ''}`}
                      >
                        {col.cell ? col.cell(row) : row[col.accessor]}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {total > 0 && onPageChange && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        )}
      </div>

      {/* Mobile Card List View (< sm screens) */}
      <div className="sm:hidden space-y-3">
        {data.map((row, rowIdx) => (
          <div
            key={row.id || rowIdx}
            onClick={() => onRowClick && onRowClick(row)}
            className="bg-white dark:bg-surface-card rounded-2xl p-4 border border-border shadow-sm space-y-2.5"
          >
            {renderMobileCard ? (
              renderMobileCard(row)
            ) : (
              <div className="space-y-1.5 text-xs">
                {columns.map((col, colIdx) => (
                  <div key={colIdx} className="flex justify-between items-center py-1 border-b border-border last:border-none">
                    <span className="font-medium text-content-muted">{col.header}:</span>
                    <span className="text-content font-semibold">
                      {col.cell ? col.cell(row) : row[col.accessor]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {total > 0 && onPageChange && (
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        )}
      </div>
    </div>
  );
}
