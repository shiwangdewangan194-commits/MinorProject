import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { challansApi } from '../api/challans';
import { useDebounce } from '../hooks/useDebounce';
import { DataTable } from '../components/DataTable';
import { StatusBadge } from '../components/StatusBadge';
import { formatINR, formatDateTime } from '../utils/format';
import toast from 'react-hot-toast';
import {
  Receipt,
  Search,
  CreditCard,
  FileCheck,
  Loader2,
  X,
  Calendar,
} from 'lucide-react';

export function Challans() {
  const navigate = useNavigate();

  const [challans, setChallans] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);

  // Tabs: 'all', 'unpaid', 'paid', 'overdue'
  const [statusTab, setStatusTab] = useState('all');
  const [counts, setCounts] = useState({ all: 0, paid: 0, unpaid: 0, overdue: 0 });

  // Date filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Checkbox Selection for Bulk Payment
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkPaying, setBulkPaying] = useState(false);

  const fetchChallans = useCallback(async () => {
    setLoading(true);
    try {
      const res = await challansApi.list({
        q: debouncedSearch,
        status: statusTab,
        from: fromDate || undefined,
        to: toDate || undefined,
        page,
        pageSize,
      });
      setChallans(res.items || []);
      setTotal(res.total || 0);
      if (res.counts) {
        setCounts(res.counts);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load challans');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusTab, fromDate, toDate, page, pageSize]);

  useEffect(() => {
    fetchChallans();
  }, [fetchChallans]);

  // Optimistic Pay Now action with rollback
  const handlePayNow = async (challan, e) => {
    if (e) e.stopPropagation();
    const originalChallans = [...challans];

    // Optimistic Update
    setChallans((prev) =>
      prev.map((c) =>
        c.id === challan.id
          ? { ...c, status: 'paid', paid_at: new Date().toISOString() }
          : c
      )
    );
    setCounts((prev) => ({
      ...prev,
      paid: prev.paid + 1,
      unpaid: Math.max(0, prev.unpaid - 1),
    }));

    try {
      await challansApi.pay(challan.id);
      toast.success(`Payment processed for Challan #${challan.challan_no}`);
      fetchChallans();
    } catch (err) {
      // Rollback on failure
      setChallans(originalChallans);
      setCounts((prev) => ({
        ...prev,
        paid: Math.max(0, prev.paid - 1),
        unpaid: prev.unpaid + 1,
      }));
      toast.error(err.response?.data?.message || 'Payment failed. Please retry.');
    }
  };

  // Bulk Payment
  const handleBulkPay = async () => {
    if (selectedIds.length === 0 || bulkPaying) return;
    setBulkPaying(true);

    try {
      const res = await challansApi.bulkPay(selectedIds);
      if (res.totalSucceeded > 0) {
        toast.success(`Successfully collected payment for ${res.totalSucceeded} challan(s)!`);
      }
      if (res.totalFailed > 0) {
        toast.error(`${res.totalFailed} challan(s) could not be processed.`);
      }
      setSelectedIds([]);
      fetchChallans();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk payment failed');
    } finally {
      setBulkPaying(false);
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    const selectableRows = challans.filter((c) => c.status === 'unpaid');
    const allSelected = selectableRows.length > 0 && selectableRows.every((r) => selectedIds.includes(r.id));
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableRows.map((r) => r.id));
    }
  };

  // Calculate selected total sum
  const selectedTotalSum = challans
    .filter((c) => selectedIds.includes(c.id))
    .reduce((sum, c) => sum + (Number(c.total_amount) || 0), 0);

  const columns = [
    {
      header: 'Challan No',
      accessor: 'challan_no',
      cell: (row) => (
        <span className="font-mono font-bold text-xs text-content bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-border">
          {row.challan_no}
        </span>
      ),
    },
    {
      header: 'Vehicle Plate',
      accessor: 'plate_no',
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-xs text-content">{row.plate_no}</span>
          <div className="text-[11px] text-content-muted">{row.owner_name}</div>
        </div>
      ),
    },
    {
      header: 'Violation Type',
      accessor: 'violation_type',
      cell: (row) => (
        <div>
          <div className="font-semibold text-content">{row.violation_type}</div>
          <div className="text-[11px] text-content-muted">{row.location}</div>
        </div>
      ),
    },
    {
      header: 'Fine Amount',
      accessor: 'total_amount',
      align: 'right',
      cell: (row) => (
        <span className="font-mono font-bold text-sm text-content">
          {formatINR(row.total_amount)}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Issued Date',
      accessor: 'issued_at',
      cell: (row) => (
        <span className="text-xs text-content-muted">
          {formatDateTime(row.issued_at)}
        </span>
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          {row.status === 'unpaid' && (
            <button
              type="button"
              onClick={(e) => handlePayNow(row, e)}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pay Now</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate(`/challans/${row.id}`)}
            className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="View & Print Official Receipt"
          >
            <FileCheck className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
          Challans & Revenue Management
        </h1>
        <p className="text-xs sm:text-sm text-content-muted mt-0.5">
          Process traffic citations, collect fine dues, execute bulk payments, and print municipal receipts
        </p>
      </div>

      {/* Tabs: All, Unpaid, Paid, Overdue (>30 days) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => {
            setStatusTab('all');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            statusTab === 'all'
              ? 'bg-navy-900 text-white dark:bg-amber-400 dark:text-navy-900 shadow-sm'
              : 'text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          All Citations ({counts.all})
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('unpaid');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            statusTab === 'unpaid'
              ? 'bg-rose-600 text-white shadow-sm'
              : 'text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Pending Unpaid ({counts.unpaid})
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('paid');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            statusTab === 'paid'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Paid & Cleared ({counts.paid})
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('overdue');
            setPage(1);
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            statusTab === 'overdue'
              ? 'bg-amber-500 text-navy-900 shadow-sm'
              : 'text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          Overdue (&gt;30 Days) ({counts.overdue})
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-surface-card rounded-2xl p-4 border border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by challan #, plate #, or owner..."
            className="w-full pl-9 pr-4 py-2 bg-surface dark:bg-slate-800 border border-border text-content text-sm rounded-xl outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-surface dark:bg-slate-800 border border-border rounded-lg text-content"
          />
          <span className="text-content-muted">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 bg-surface dark:bg-slate-800 border border-border rounded-lg text-content"
          />

          {(fromDate || toDate || search) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSearch('');
                setPage(1);
              }}
              className="p-1.5 text-rose-600 hover:text-rose-700 font-semibold"
              title="Clear filters"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Challans Table with selectable checkboxes */}
      <DataTable
        columns={columns}
        data={challans}
        loading={loading}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        selectable={true}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelectRow}
        onToggleSelectAll={toggleSelectAll}
        emptyIcon={Receipt}
        emptyTitle="No challan records found"
        emptyDescription="No traffic citations match the active status or filters."
        onRowClick={(row) => navigate(`/challans/${row.id}`)}
      />

      {/* Sticky Bulk Payment Action Bar (Sticks to bottom when items selected) */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-8 z-40 bg-navy-900 text-white rounded-2xl p-4 shadow-2xl border border-navy-700 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div>
            <span className="text-xs text-slate-400 block">Bulk Settlement</span>
            <div className="text-sm font-bold text-white">
              {selectedIds.length} challan(s) selected •{' '}
              <span className="text-amber-400 font-mono">{formatINR(selectedTotalSum)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white rounded-xl"
            >
              Deselect All
            </button>
            <button
              type="button"
              onClick={handleBulkPay}
              disabled={bulkPaying}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 transition disabled:opacity-50"
            >
              {bulkPaying && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Collect {formatINR(selectedTotalSum)}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
