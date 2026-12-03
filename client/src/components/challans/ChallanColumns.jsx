import { StatusBadge } from '../StatusBadge';
import { formatINR, formatDateTime } from '../../utils/format';
import { CreditCard, FileCheck } from 'lucide-react';

export function buildChallanColumns({ onPayNow, onViewReceipt }) {
  return [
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
        <span className="text-xs text-content-muted">{formatDateTime(row.issued_at)}</span>
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-2">
          {row.status === 'unpaid' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPayNow(row, e);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Pay Now</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewReceipt(row.id);
            }}
            className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="View & Print Official Receipt"
            aria-label={`View receipt ${row.challan_no}`}
          >
            <FileCheck className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];
}
