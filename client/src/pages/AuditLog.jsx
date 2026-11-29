import { useState, useEffect, useCallback } from 'react';
import { auditApi } from '../api/audit';
import { PageHeader } from '../components/PageHeader';
import { Pagination } from '../components/Pagination';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';
import toast from 'react-hot-toast';
import {
  FileText,
  Search,
  Filter,
  Eye,
  ShieldCheck,
  Globe,
  Clock,
  User,
} from 'lucide-react';

function getActionBadgeStyle(action) {
  if (action?.includes('create') || action?.includes('restore')) {
    return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40';
  }
  if (action?.includes('archive') || action?.includes('delete')) {
    return 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40';
  }
  if (action?.includes('pay')) {
    return 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border-sky-200 dark:border-sky-800/40';
  }
  if (action?.includes('update') || action?.includes('fine')) {
    return 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40';
  }
  return 'bg-slate-50 dark:bg-navy-800 text-content-secondary border-border-subtle';
}

export function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Details Modal
  const [selectedLog, setSelectedLog] = useState(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditApi.list({
        page,
        pageSize,
        action: actionFilter || undefined,
        q: searchQuery || undefined,
      });
      const list = Array.isArray(res) ? res : (res?.items || res?.logs || []);
      setLogs(list);
      setPagination({
        page: res?.page || 1,
        pageSize: res?.pageSize || 20,
        total: res?.total !== undefined ? res.total : list.length,
        totalPages: res?.totalPages || Math.ceil((res?.total || list.length) / pageSize) || 1,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, actionFilter, searchQuery]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchLogs();
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <PageHeader
        title="Security & System Audit Log"
        subtitle="Immutable legal audit trail of record creations, archival, fine updates, and settlements"
        breadcrumbs={[{ label: 'Dashboard', href: '/dashboard' }, { label: 'Audit Trail' }]}
      />

      {/* Filter and Search Bar */}
      <div className="bg-surface rounded-2xl border border-border-subtle p-4 shadow-xs space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-content-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by actor, entity ID, or keyword..."
              className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-border-subtle bg-surface-subtle text-content-primary focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-content-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <select
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-8 py-2 text-xs font-semibold rounded-xl border border-border-subtle bg-surface text-content-primary focus:ring-2 focus:ring-amber-400 focus:outline-hidden appearance-none"
              >
                <option value="">All Action Types</option>
                <option value="vehicle.create">Vehicle: Create</option>
                <option value="vehicle.archive">Vehicle: Archive</option>
                <option value="vehicle.restore">Vehicle: Restore</option>
                <option value="violation.create">Violation: Create</option>
                <option value="challan.pay">Challan: Payment</option>
                <option value="fine.update">Fines: Tariff Change</option>
                <option value="officer.create">Officer: Create</option>
                <option value="officer.update_zone">Officer: Zone Update</option>
                <option value="officer.delete">Officer: Delete</option>
                <option value="admin.reset">Admin: Reset</option>
              </select>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-950 text-xs font-semibold rounded-xl hover:bg-navy-800 transition"
            >
              Filter
            </button>
          </div>
        </form>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-surface rounded-2xl border border-border-subtle shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <h2 className="text-base font-bold text-content-primary">Activity Stream</h2>
          </div>
          <span className="text-xs font-mono font-medium text-content-muted">
            Total {pagination.total} records recorded
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-content-muted space-y-2">
            <FileText className="w-8 h-8 mx-auto text-content-muted opacity-40" />
            <p className="font-semibold text-content-primary">No audit records found</p>
            <p className="text-xs">Adjust your search parameters or filter criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-surface-subtle text-content-secondary uppercase text-[11px] font-bold tracking-wider border-b border-border-subtle">
                <tr>
                  <th className="px-5 py-3.5">Timestamp</th>
                  <th className="px-5 py-3.5">Actor</th>
                  <th className="px-5 py-3.5">Action</th>
                  <th className="px-5 py-3.5">Entity</th>
                  <th className="px-5 py-3.5">Source IP</th>
                  <th className="px-5 py-3.5 text-right">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-subtle/50 transition">
                    <td className="px-5 py-3.5 whitespace-nowrap text-content-muted text-xs">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-content-muted" />
                        <span>{new Date(log.created_at || log.createdAt).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-content-primary whitespace-nowrap">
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
                    <td className="px-5 py-3.5 font-mono text-xs text-content-secondary whitespace-nowrap">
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
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-surface-subtle hover:bg-surface border border-border-subtle text-content-primary transition"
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

        {/* Pagination Bar */}
        <div className="p-4 border-t border-border-subtle bg-surface">
          <Pagination
            page={pagination.page}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onPageChange={(p) => setPage(p)}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(1);
            }}
          />
        </div>
      </div>

      {/* JSON Inspection Modal */}
      <Modal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event #${selectedLog?.id} Details`}
        description={`${selectedLog?.action} performed by ${selectedLog?.actorName} on ${
          selectedLog?.createdAt ? new Date(selectedLog.createdAt).toLocaleString() : ''
        }`}
      >
        <div className="space-y-3">
          <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl font-mono text-xs overflow-x-auto max-h-80 border border-slate-800">
            <pre>{JSON.stringify(selectedLog?.details || {}, null, 2)}</pre>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setSelectedLog(null)}
              className="px-4 py-2 text-xs font-semibold bg-navy-900 dark:bg-amber-400 text-white dark:text-navy-950 rounded-xl"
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
