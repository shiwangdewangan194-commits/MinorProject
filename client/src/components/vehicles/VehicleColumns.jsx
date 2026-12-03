import { StatusBadge } from '../StatusBadge';
import { Eye, EyeOff, Archive, RotateCcw, Trash2, Edit2 } from 'lucide-react';

function maskPhoneNumber(phone) {
  if (!phone || phone.length < 10) return phone;
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length !== 10) return phone;
  return `${digits.slice(0, 2)}XXX XX${digits.slice(7)}`;
}

export function buildVehicleColumns({
  isAdmin,
  revealedPhones,
  onTogglePhoneReveal,
  onOpenEdit,
  onOpenConfirm,
}) {
  return [
    {
      header: 'Plate No',
      accessor: 'plate_no',
      cell: (row) => (
        <span className="font-mono font-bold text-xs text-content bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-border">
          {row.plate_no}
        </span>
      ),
    },
    {
      header: 'Owner Name',
      accessor: 'owner_name',
      cell: (row) => (
        <div>
          <div className="font-bold text-content">{row.owner_name}</div>
          {row.owner_cnic && (
            <div className="text-[11px] text-content-muted font-mono">
              ID: {row.owner_cnic.slice(0, 4)}••••{row.owner_cnic.slice(-2)}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Phone',
      accessor: 'owner_phone',
      cell: (row) => {
        const isRevealed = Boolean(revealedPhones[row.id]);
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs text-content">
            <span>{isRevealed ? row.owner_phone : maskPhoneNumber(row.owner_phone)}</span>
            <button
              type="button"
              onClick={(e) => onTogglePhoneReveal(row.id, e)}
              className="p-1 text-slate-400 hover:text-content rounded"
              aria-label={isRevealed ? 'Hide phone number' : 'Reveal phone number'}
            >
              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        );
      },
    },
    {
      header: 'Type & Model',
      accessor: 'vehicle_type',
      cell: (row) => (
        <div>
          <div className="font-semibold text-content">{row.vehicle_type}</div>
          <div className="text-xs text-content-muted">
            {row.vehicle_model || 'Standard'}
            {row.vehicle_color ? ` • ${row.vehicle_color}` : ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: 'archived_at',
      cell: (row) => (
        <StatusBadge
          status={row.archived_at ? 'archived' : 'active'}
          label={row.archived_at ? 'Archived' : 'Active'}
        />
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenEdit(row, e);
            }}
            className="p-1.5 text-content-muted hover:text-content hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="Edit vehicle details"
            aria-label={`Edit ${row.plate_no}`}
          >
            <Edit2 className="w-4 h-4" />
          </button>

          {row.archived_at ? (
            isAdmin && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenConfirm(row, 'restore', e);
                }}
                className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition"
                title="Restore vehicle to active status"
                aria-label={`Restore ${row.plate_no}`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenConfirm(row, 'archive', e);
                }}
                className="p-1.5 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg transition"
                title="Archive vehicle"
                aria-label={`Archive ${row.plate_no}`}
              >
                <Archive className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenConfirm(row, 'delete', e);
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                title="Delete vehicle"
                aria-label={`Delete ${row.plate_no}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];
}
