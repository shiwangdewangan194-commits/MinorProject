import { useState, useCallback, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { challansApi } from '../api/challans';
import { getApiErrorMessage } from '../api/http';
import { useDebounce } from '../hooks/useDebounce';
import { useFetch } from '../hooks/useFetch';
import { DataTable } from '../components/DataTable';
import { buildChallanColumns } from '../components/challans/ChallanColumns';
import { ChallanBulkBar } from '../components/challans/ChallanBulkBar';
import toast from 'react-hot-toast';
import { Receipt, Search, X, Calendar } from 'lucide-react';

export function Challans() {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [statusTab, setStatusTab] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkPaying, setBulkPaying] = useState(false);

  const loadChallans = useCallback(
    ({ signal }) =>
      challansApi.list(
        {
          q: debouncedSearch,
          status: statusTab,
          from: fromDate || undefined,
          to: toDate || undefined,
          page,
          pageSize,
        },
        { signal }
      ),
    [debouncedSearch, statusTab, fromDate, toDate, page, pageSize]
  );

  const { data: res, loading, error, refetch, setData } = useFetch(loadChallans);
  const challans = useMemo(() => res?.items || [], [res]);
  const total = res?.total || 0;
  const counts = res?.counts || { all: 0, paid: 0, unpaid: 0, overdue: 0 };

  useEffect(() => {
    setSelectedIds((prev) =>
      prev.filter((id) => challans.some((c) => c.id === id && c.status === 'unpaid'))
    );
  }, [challans]);

  const handlePayNow = async (challan, e) => {
    if (e) e.stopPropagation();
    const prevSnapshot = res;

    setData((prev) =>
      prev
        ? {
            ...prev,
            items: (prev.items || []).map((c) =>
              c.id === challan.id ? { ...c, status: 'paid', paid_at: new Date().toISOString() } : c
            ),
            counts: prev.counts
              ? {
                  ...prev.counts,
                  paid: prev.counts.paid + 1,
                  unpaid: Math.max(0, prev.counts.unpaid - 1),
                }
              : prev.counts,
          }
        : prev
    );

    try {
      await challansApi.pay(challan.id);
      toast.success(`Payment processed for Challan #${challan.challan_no}`);
      refetch();
    } catch (err) {
      setData(prevSnapshot);
      toast.error(getApiErrorMessage(err, 'Payment failed. Please retry.'));
    }
  };

  const handleBulkPay = async () => {
    if (selectedIds.length === 0 || bulkPaying) return;
    setBulkPaying(true);

    try {
      const bulkRes = await challansApi.bulkPay(selectedIds);
      if (bulkRes.totalSucceeded > 0) {
        toast.success(`Successfully collected payment for ${bulkRes.totalSucceeded} challan(s)!`);
      }
      if (bulkRes.totalFailed > 0) {
        toast.error(`${bulkRes.totalFailed} challan(s) could not be processed.`);
      }
      setSelectedIds([]);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Bulk payment failed'));
    } finally {
      setBulkPaying(false);
    }
  };

  const toggleSelectRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    const selectableRows = challans.filter((c) => c.status === 'unpaid');
    const allSelected =
      selectableRows.length > 0 && selectableRows.every((r) => selectedIds.includes(r.id));
    setSelectedIds(allSelected ? [] : selectableRows.map((r) => r.id));
  };

  const selectedTotalSum = challans
    .filter((c) => selectedIds.includes(c.id))
    .reduce((sum, c) => sum + (Number(c.total_amount) || 0), 0);

  const columns = buildChallanColumns({
    onPayNow: handlePayNow,
    onViewReceipt: (id) => navigate(`/challans/${id}`),
  });

  const tabs = [
    {
      id: 'all',
      label: `All Citations (${counts.all})`,
      activeCls: 'bg-navy-900 text-white dark:bg-amber-400 dark:text-navy-900 shadow-sm',
    },
    {
      id: 'unpaid',
      label: `Pending Unpaid (${counts.unpaid})`,
      activeCls: 'bg-rose-600 text-white shadow-sm',
    },
    {
      id: 'paid',
      label: `Paid & Cleared (${counts.paid})`,
      activeCls: 'bg-emerald-600 text-white shadow-sm',
    },
    {
      id: 'overdue',
      label: `Overdue (>30 Days) (${counts.overdue})`,
      activeCls: 'bg-amber-500 text-navy-900 shadow-sm',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
          Challans &amp; Revenue Management
        </h1>
        <p className="text-xs sm:text-sm text-content-muted mt-0.5">
          Process traffic citations, collect fine dues, execute bulk payments, and print municipal
          receipts
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setStatusTab(tab.id);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              statusTab === tab.id
                ? tab.activeCls
                : 'text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white dark:bg-surface-card rounded-2xl p-4 border border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            aria-label="Search challans by number, plate, or owner"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by challan #, plate #, or owner..."
            className="w-full pl-9 pr-4 py-2 bg-surface dark:bg-slate-800 border border-border text-content text-sm rounded-xl outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="date"
            aria-label="Filter challans from date"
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
            aria-label="Filter challans to date"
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
              aria-label="Clear filters"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={challans}
        loading={loading}
        error={
          error ? { title: 'Unable to load challans', message: getApiErrorMessage(error) } : null
        }
        onRetry={refetch}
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

      <ChallanBulkBar
        selectedCount={selectedIds.length}
        totalAmount={selectedTotalSum}
        bulkPaying={bulkPaying}
        onClear={() => setSelectedIds([])}
        onBulkPay={handleBulkPay}
      />
    </div>
  );
}
