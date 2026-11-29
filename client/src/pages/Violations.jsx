import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { violationsApi } from '../api/violations';
import { vehiclesApi } from '../api/vehicles';
import { finesApi } from '../api/fines';
import { officersApi } from '../api/officers';
import { StatusBadge } from '../components/StatusBadge';
import { Combobox } from '../components/Combobox';
import { Pagination } from '../components/Pagination';
import { Skeleton } from '../components/Skeleton';
import { formatINR, formatDateTime } from '../utils/format';
import { useDebounce } from '../hooks/useDebounce';
import toast from 'react-hot-toast';
import {
  MapPin,
  Search,
  Plus,
  Loader2,
  FileCheck,
} from 'lucide-react';

const COMMON_LOCATIONS = [
  'Ring Road Jn 4, North Zone',
  'Marine Drive Signal, South Zone',
  'Central Bus Station Corridor',
  'Airport Expressway Toll Plaza',
  'Tech Park Junction, East Zone',
  'MG Road Metro Station Signal',
];

export function Violations() {
  const navigate = useNavigate();

  // Fines schedule
  const [fines, setFines] = useState([]);
  const [officers, setOfficers] = useState([]);

  // Form State
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleQuery, setVehicleQuery] = useState('');
  const [matchedVehicles, setMatchedVehicles] = useState([]);
  const [searchingVehicles, setSearchingVehicles] = useState(false);

  const [violationType, setViolationType] = useState('Over Speeding');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Filter & Pagination State
  const [violations, setViolations] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [typeFilter, setTypeFilter] = useState('');
  const [officerFilter, setOfficerFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const sortField = 'created_at';
  const sortDir = 'desc';
  const [listSearch, setListSearch] = useState('');
  const debouncedListSearch = useDebounce(listSearch, 300);
  const [loadingList, setLoadingList] = useState(true);

  // Load fines and officers
  useEffect(() => {
    finesApi
      .list()
      .then((data) => {
        const list = Array.isArray(data) ? data : (data?.fines || data?.data || []);
        if (list && list.length > 0) {
          setFines(list);
          const firstActive = list.find((f) => f.is_active || f.isActive);
          if (firstActive) setViolationType(firstActive.violation_type || firstActive.type);
        }
      })
      .catch(() => setFines([]));

    officersApi
      .list()
      .then((data) => {
        const list = Array.isArray(data) ? data : (data?.items || data?.data || []);
        setOfficers(list);
      })
      .catch(() => setOfficers([]));
  }, []);

  // Search vehicles for Combobox
  const handleVehicleSearch = useCallback(async (query) => {
    setVehicleQuery(query);
    if (!query.trim()) {
      setMatchedVehicles([]);
      return;
    }
    setSearchingVehicles(true);
    try {
      const res = await vehiclesApi.list({ q: query, pageSize: 6 });
      setMatchedVehicles(res.items || []);
    } catch (_e) {
      setMatchedVehicles([]);
    } finally {
      setSearchingVehicles(false);
    }
  }, []);

  // Fetch paginated violations
  const fetchViolations = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await violationsApi.list({
        page,
        pageSize,
        type: typeFilter || undefined,
        officerId: officerFilter || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
        sort: sortField,
        dir: sortDir,
        q: debouncedListSearch || undefined,
      });
      setViolations(res.items || []);
      setTotal(res.total || 0);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load violations');
    } finally {
      setLoadingList(false);
    }
  }, [page, pageSize, typeFilter, officerFilter, fromDate, toDate, sortField, sortDir, debouncedListSearch]);

  useEffect(() => {
    fetchViolations();
  }, [fetchViolations]);

  const activeFineAmount = Array.isArray(fines)
    ? fines.find((f) => (f.violation_type || f.type) === violationType)?.amount || 1500
    : 1500;

  const handleRecordViolation = async (e) => {
    e.preventDefault();
    if (!selectedVehicle) {
      toast.error('Please select an active registered vehicle.');
      return;
    }
    if (!location.trim()) {
      toast.error('Please specify the infraction location.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await violationsApi.record({
        vehicle_id: selectedVehicle.id,
        plate_no: selectedVehicle.plate_no,
        violation_type: violationType,
        location: location.trim(),
        notes: notes ? notes.trim() : undefined,
      });

      toast.success(
        (t) => (
          <div className="flex items-center justify-between gap-3">
            <span>Violation recorded! Challan #{res.challan.challan_no}</span>
            <button
              onClick={() => {
                toast.dismiss(t.id);
                navigate(`/challans/${res.challan.id}`);
              }}
              className="px-2 py-1 bg-navy-900 text-white rounded font-bold text-xs"
            >
              View challan
            </button>
          </div>
        ),
        { duration: 5000 }
      );

      // Reset form
      setSelectedVehicle(null);
      setVehicleQuery('');
      setLocation('');
      setNotes('');
      fetchViolations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record violation');
    } finally {
      setSubmitting(false);
    }
  };

  const comboboxItems = matchedVehicles.map((v) => ({
    value: v.id,
    label: v.plate_no,
    subtitle: `${v.owner_name} • ${v.vehicle_type} ${v.vehicle_model || ''}`,
    raw: v,
  }));

  const totalPages = Math.ceil(total / pageSize) || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
          Violations & Penalty Issuance
        </h1>
        <p className="text-xs sm:text-sm text-content-muted mt-0.5">
          Record moving and parking infractions, preview server-calculated fines, and track citations
        </p>
      </div>

      {/* Two-Panel Layout on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Record Violation Form & Sticky Summary (5 Cols) */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Plus className="w-5 h-5 text-amber-500" />
              <h2 className="text-base font-bold text-content">Record New Violation</h2>
            </div>

            <form onSubmit={handleRecordViolation} className="space-y-4">
              {/* Vehicle Selection Combobox */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-content uppercase tracking-wider">
                  Target Vehicle (Plate or Owner) *
                </label>
                <Combobox
                  items={comboboxItems}
                  value={selectedVehicle?.id || ''}
                  onChange={(val, item) => setSelectedVehicle(item.raw)}
                  placeholder="Type plate number (e.g. KA-01)..."
                  loading={searchingVehicles}
                  onSearch={handleVehicleSearch}
                />
                {!selectedVehicle && vehicleQuery.length >= 3 && matchedVehicles.length === 0 && !searchingVehicles && (
                  <div className="text-xs text-amber-600 dark:text-amber-400 mt-1 flex items-center justify-between">
                    <span>Vehicle not registered.</span>
                    <Link to="/vehicles" className="font-bold underline">
                      Register vehicle first
                    </Link>
                  </div>
                )}
              </div>

              {/* Selected Vehicle Chip */}
              {selectedVehicle && (
                <div className="p-3 bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-2xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-bold text-content block text-sm">
                      {selectedVehicle.plate_no}
                    </span>
                    <span className="text-content-muted">
                      {selectedVehicle.owner_name} • {selectedVehicle.vehicle_type}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVehicle(null)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}

              {/* Violation Type Select */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-content uppercase tracking-wider">
                  Violation Infraction Type *
                </label>
                <select
                  value={violationType}
                  onChange={(e) => setViolationType(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400 font-semibold"
                >
                  {Array.isArray(fines) &&
                    fines.map((f) => {
                      const vType = f.violation_type || f.type;
                      return (
                        <option key={f.id} value={vType}>
                          {vType} — {formatINR(f.amount)}
                        </option>
                      );
                    })}
                </select>
              </div>

              {/* Server Fine Preview Badge */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-border rounded-2xl flex items-center justify-between">
                <span className="text-xs text-content-muted font-medium">Server Computed Fine:</span>
                <span className="text-base font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatINR(activeFineAmount)}
                </span>
              </div>

              {/* Location Input with Quick Suggestion Chips */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-content uppercase tracking-wider">
                  Infraction Location *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Ring Road Junction 4"
                    required
                    className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COMMON_LOCATIONS.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocation(loc)}
                      className="px-2 py-0.5 rounded-lg text-[10px] bg-slate-100 dark:bg-slate-800 text-content-muted hover:text-content hover:bg-slate-200 transition"
                    >
                      {loc.split(',')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Notes */}
              <div className="space-y-1">
                <label className="block text-xs font-bold text-content uppercase tracking-wider">
                  Officer Field Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional context or vehicle condition notes..."
                  rows={2}
                  className="w-full px-3.5 py-2 text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400 resize-none"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting || !selectedVehicle || !location.trim()}
                className="w-full py-3 bg-navy-900 hover:bg-navy-800 text-white dark:bg-amber-400 dark:hover:bg-amber-500 dark:text-navy-900 font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Issue Violation & Generate Challan</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Panel: Filterable, Paginated Violations List (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-surface-card rounded-3xl border border-border p-5 shadow-sm space-y-4">
            {/* Filter Controls Row */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={listSearch}
                    onChange={(e) => {
                      setListSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search violations by plate or location..."
                    className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none focus:ring-2 focus:ring-amber-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={typeFilter}
                    onChange={(e) => {
                      setTypeFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-2.5 py-2 text-xs font-medium bg-surface dark:bg-slate-800 border border-border rounded-xl text-content outline-none"
                  >
                    <option value="">All Infractions</option>
                    {fines.map((f) => (
                      <option key={f.id} value={f.violation_type}>
                        {f.violation_type}
                      </option>
                    ))}
                  </select>

                  <select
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

              {/* Date Filter & Sort Row */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-content-muted font-medium">Date Range:</span>
                <input
                  type="date"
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
                  value={toDate}
                  onChange={(e) => {
                    setToDate(e.target.value);
                    setPage(1);
                  }}
                  className="px-2.5 py-1 text-xs bg-surface dark:bg-slate-800 border border-border rounded-lg text-content"
                />

                {(fromDate || toDate || typeFilter || officerFilter || listSearch) && (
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

            {/* Violations Feed */}
            {loadingList ? (
              <div className="space-y-3 py-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : violations.length === 0 ? (
              <div className="py-12 text-center text-xs text-content-muted">
                No recorded violations matching the filter criteria.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {violations.map((v) => (
                  <div key={v.id} className="py-3.5 flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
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
                      <p className="text-[11px] text-slate-400">
                        {formatDateTime(v.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="font-mono font-bold text-sm text-content">
                        {formatINR(v.fine_amount)}
                      </span>
                      {v.challan_status && (
                        <StatusBadge status={v.challan_status} />
                      )}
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

            {/* Pagination Controls */}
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
        </div>
      </div>
    </div>
  );
}
