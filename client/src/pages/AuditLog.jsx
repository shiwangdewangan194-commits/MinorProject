import { useState, useCallback } from 'react';
import { auditApi } from '../api/audit';
import { useFetch } from '../hooks/useFetch';
import { useDebounce } from '../hooks/useDebounce';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import { ErrorState } from '../components/ErrorState';
import { EmptyState } from '../components/EmptyState';
import { formatDateTime } from '../utils/format';
import { FileText, Search, Filter, Eye, ShieldCheck, Globe, Clock, User } from 'lucide-react';

function getActionBadgeStyle(action = '') {
  const upper = action.toUpperCase();
  if (upper.includes('CREATE') || upper.includes('RESTORE') || upper.includes('AI_')) {
    return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';
  }
  if (upper.includes('ARCHIVE') || upper.includes('DELETE') || upper.includes('RESET')) {
    return 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40';
  }
  if (upper.includes('PAY')) {
    return 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800/40';
  }
  if (upper.includes('UPDATE')) {
    return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40';
  }
  return 'bg-slate-50 dark:bg-navy-800 text-content-muted border-border';
}

export function AuditLog() {
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedActor = useDebounce(searchQuery, 300);
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedLog, setSelectedLog] = useState(null);

  const loadLogs = useCallback(
    ({ signal }) =>
      auditApi.list(
        {
          page,
          pageSize,
          action: actionFilter || undefined,
          actor: debouncedActor || undefined,
        },
        { signal }
      ),
    [page, pageSize, actionFilter, debouncedActor]
  );

  const { data: res, loading, error, refetch } = useFetch(loadLogs);
  const logs = Array.isArray(res) ? res : res?.items || res?.logs || [];
  const total = res?.total !== undefined ? res.total : logs.length;
  const totalPages = res?.totalPages || Math.ceil(total / pageSize) || 1;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    refetch();
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <PageHeader
        title="Security & System Audit Log"
        description="Immutable legal audit trail of record creations, archival, fine updates, and settlements"
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Audit Trail' }]}
      />

      <div className="bg-white dark:bg-surface-card rounded-2xl border border-border p-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-content-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Filter audit logs by actor name"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by actor name..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-border bg-surface dark:bg-slate-800 text-content focus:ring-2 focus:ring-amber-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-content-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by audit action type"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-8 py-2 text-xs font-semibold rounded-xl border border-border bg-surface dark:bg-slate-800 text-content focus:ring-2 focus:ring-amber-400 focus:outline-none"
              >
                <option value="">All Action Types</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="ARCHIVE">ARCHIVE</option>
                <option value="RESTORE">RESTORE</option>
                <option value="DELETE">DELETE</option>
                <option value="PAY">PAY</option>
                <option value="BULK_PAY">BULK_PAY</option>
                <option value="UPDATE_ZONE">UPDATE_ZONE</option>
                <option value="CHANGE_PASSWORD">CHANGE_PASSWORD</option>
                <option value="RESET_DEMO_DATA">RESET_DEMO_DATA</option>
                <option value="AI_SUGGESTION_ACCEPTED">AI_SUGGESTION_ACCEPTED</option>
                <option value="VIEW_AI_INSIGHTS">VIEW_AI_INSIGHTS</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-900 text-xs font-semibold rounded-xl hover:bg-navy-800 transition"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {error ? (
        <ErrorState title="Unable to load audit logs" error={error} onRetry={refetch} />
      ) : (
        <div className="bg-white dark:bg-surface-card rounded-2xl border border-border shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-bold text-content">Activity Stream</h2>
            </div>
            <span className="text-xs font-mono font-medium text-content-muted">
              Total {total} records recorded
            </span>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No audit records found"
              description="Adjust your actor search or action filter criteria."
              className="border-0 rounded-none"
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-left">
                <thead className="bg-surface-muted dark:bg-slate-900/60 text-content-muted uppercase text-[11px] font-bold tracking-wider border-b border-border">
                  <tr>
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">Actor</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Entity</th>
                    <th className="px-5 py-3.5">Source IP</th>
                    <th className="px-5 py-3.5 text-right">Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap text-content-muted text-xs">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-content-muted" />
                          <span>{formatDateTime(log.created_at || log.createdAt)}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-content whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-content-muted" />
                          <span>{log.actor_name || log.actorName}</span>
                          {(log.actor_id || log.actorId) && (
                            <span className="font-mono text-[11px] text-content-muted">
                              (#{log.actor_id || log.actorId})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getActionBadgeStyle(
                            log.action
                          )}`}
                        >
                          {log.action}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-content-muted whitespace-nowrap">
                        {log.entity} #{log.entity_id || log.entityId || 'N/A'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-content-muted whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Globe className="w-3 h-3 text-content-muted" />
                          <span>{log.ip || '127.0.0.1'}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-border text-content transition"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-500" />
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {total > 0 && (
            <Pagination
              page={res?.page || page}
              pageSize={res?.pageSize || pageSize}
              total={total}
              totalPages={totalPages}
              onPageChange={(p) => setPage(p)}
              onPageSizeChange={(sz) => {
                setPageSize(sz);
                setPage(1);
              }}
            />
          )}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event #${selectedLog?.id} Details`}
        description={
          selectedLog
            ? `${selectedLog.action} performed by ${selectedLog.actor_name || selectedLog.actorName || 'System'} on ${
                selectedLog.created_at || selectedLog.createdAt
                  ? formatDateTime(selectedLog.created_at || selectedLog.createdAt)
                  : ''
              }`
            : ''
        }
      >
        <div className="space-y-3">
          <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl font-mono text-xs overflow-x-auto max-h-80 border border-slate-800">
            <pre>{JSON.stringify(selectedLog?.details || {}, null, 2)}</pre>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setSelectedLog(null)}
              className="px-4 py-2 text-xs font-semibold bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-900 rounded-xl"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default AuditLog;
