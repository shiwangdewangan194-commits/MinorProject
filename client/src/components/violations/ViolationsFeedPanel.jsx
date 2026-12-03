import { Link } from 'react-router-dom';
import { StatusBadge } from '../StatusBadge';
import { Pagination } from '../Pagination';
import { Skeleton } from '../Skeleton';
import { ErrorState } from '../ErrorState';
import { EmptyState } from '../EmptyState';
import { formatINR, formatDateTime } from '../../utils/format';
import { Search, FileCheck, AlertTriangle } from 'lucide-react';

export function ViolationsFeedPanel({
  fines,
  officers,
  violations,
  total,
  page,
  setPage,
  pageSize,
  setPageSize,
  typeFilter,
  setTypeFilter,
  officerFilter,
  setOfficerFilter,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  listSearch,
  setListSearch,
  loading,
  error,
  onRetry,
}) {
  const totalPages = Math.ceil(total / pageSize) || 1;
  const hasFilters = Boolean(fromDate || toDate || typeFilter || officerFilter || listSearch);

  return (
    <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-5 shadow-sm space-y-4">
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              aria-label="Search violations by plate or location"
              value={listSearch}
              onChange={(e) => {
                setListSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search violations by plate or location..."
              className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by infraction type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs font-medium bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none"
            >
              <option value="">All Infractions</option>
              {fines.map((f) => (
                <option key={f.id} value={f.violation_type || f.type}>
                  {f.violation_type || f.type}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by officer"
              value={officerFilter}
              onChange={(e) => {
                setOfficerFilter(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs font-medium bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none"
            >
              <option value="">All Officers</option>
              {Array.isArray(officers) &&
                officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-content-muted font-medium">Date Range:</span>
          <input
            type="date"
            aria-label="Filter from date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1 text-xs bg-surface dark:bg-slate-800 border border-border rounded-lg text-content"
          />
          <span className="text-content-muted">to</span>
          <input
            type="date"
            aria-label="Filter to date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1 text-xs bg-surface dark:bg-slate-800 border border-border rounded-lg text-content"
          />

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setTypeFilter('');
                setOfficerFilter('');
                setListSearch('');
                setPage(1);
              }}
              className="px-2.5 py-1 text-xs font-semibold text-rose-600 hover:underline ml-auto"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 py-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : error ? (
        <ErrorState title="Unable to load violations" error={error} onRetry={onRetry} />
      ) : violations.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No recorded violations"
          description="No recorded violations match the active filter criteria."
          className="border-0 py-8"
        />
      ) : (
        <div className="divide-y divide-border">
          {violations.map((v) => (
            <div
              key={v.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-3 text-xs"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/vehicles/${v.vehicle_id}`}
                    className="font-mono font-bold text-content hover:text-amber-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-border"
                  >
                    {v.plate_no}
                  </Link>
                  <span className="font-bold text-sm text-content truncate">
                    {v.violation_type}
                  </span>
                </div>
                <p className="text-content-muted truncate">
                  {v.location} • By {v.officer_name}
                </p>
                <p className="text-[11px] text-slate-400">{formatDateTime(v.created_at)}</p>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                <span className="font-mono font-bold text-sm text-content">
                  {formatINR(v.fine_amount)}
                </span>
                {v.challan_status && <StatusBadge status={v.challan_status} />}
                {v.challan_id && (
                  <Link
                    to={`/challans/${v.challan_id}`}
                    className="inline-flex items-center gap-1 font-semibold text-[11px] text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    <span>Challan #{v.challan_no}</span>
                    <FileCheck className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {total > 0 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      )}
    </div>
  );
}
