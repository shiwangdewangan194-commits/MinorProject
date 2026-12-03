import { Skeleton } from './Skeleton';
import { EmptyState } from './EmptyState';
import { ErrorState } from './ErrorState';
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
    const errorTitle =
      typeof error === 'object' && error?.title ? error.title : 'Unable to load records';
    return <ErrorState title={errorTitle} error={error} onRetry={onRetry} />;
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
                  const alignClass =
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left';

                  return (
                    <th
                      key={idx}
                      className={`px-4 py-3.5 text-xs font-semibold text-content-muted uppercase tracking-wider ${alignClass} ${col.headerClassName || ''}`}
                    >
                      {col.sortable && onSort ? (
                        <button
                          type="button"
                          onClick={() => onSort(col.accessor)}
                          className={`inline-flex items-center gap-1.5 hover:text-content transition-colors ${
                            col.align === 'right' ? 'justify-end' : ''
                          }`}
                        >
                          <span>{col.header}</span>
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
                        </button>
                      ) : (
                        <div
                          className={`inline-flex items-center gap-1.5 ${col.align === 'right' ? 'justify-end' : ''}`}
                        >
                          <span>{col.header}</span>
                        </div>
                      )}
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
                    onClick={(e) => {
                      if (onRowClick && !e.target.closest('button, a, input, select, textarea')) {
                        onRowClick(row);
                      }
                    }}
                    className={`transition-colors ${
                      isSelected
                        ? 'bg-amber-50/60 dark:bg-amber-950/20'
                        : onRowClick
                          ? 'hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3.5 w-10 text-center">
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
            className="bg-white dark:bg-surface-card rounded-2xl p-4 border border-border shadow-sm space-y-2.5"
          >
            {renderMobileCard ? (
              renderMobileCard(row)
            ) : (
              <div className="space-y-1.5 text-xs">
                {columns.map((col, colIdx) => (
                  <div
                    key={colIdx}
                    className="flex justify-between items-center gap-2 py-1 border-b border-border last:border-none"
                  >
                    <span className="font-medium text-content-muted shrink-0">{col.header}:</span>
                    <span className="text-content font-semibold text-right min-w-0 truncate">
                      {col.cell ? col.cell(row) : row[col.accessor]}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {onRowClick && (
              <button
                type="button"
                onClick={() => onRowClick(row)}
                className="w-full py-2 px-3 rounded-xl bg-surface-muted dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-content transition flex items-center justify-center"
              >
                View Details
              </button>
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
