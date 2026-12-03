import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { violationsApi } from '../api/violations';
import { vehiclesApi } from '../api/vehicles';
import { finesApi } from '../api/fines';
import { officersApi } from '../api/officers';
import { aiApi } from '../api/ai';
import { getApiErrorMessage } from '../api/http';
import { useDebounce } from '../hooks/useDebounce';
import { useFetch } from '../hooks/useFetch';
import { useViolationAi } from '../hooks/useViolationAi';
import { ViolationRecordForm } from '../components/violations/ViolationRecordForm';
import { ViolationsFeedPanel } from '../components/violations/ViolationsFeedPanel';
import toast from 'react-hot-toast';

export function Violations() {
  const navigate = useNavigate();

  const [fines, setFines] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [vehicleQuery, setVehicleQuery] = useState('');
  const [matchedVehicles, setMatchedVehicles] = useState([]);
  const [searchingVehicles, setSearchingVehicles] = useState(false);

  const [violationType, setViolationType] = useState('Over Speeding');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [typeFilter, setTypeFilter] = useState('');
  const [officerFilter, setOfficerFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [listSearch, setListSearch] = useState('');
  const debouncedListSearch = useDebounce(listSearch, 300);

  const ai = useViolationAi({
    setVehicleQuery,
    setMatchedVehicles,
    setSelectedVehicle,
    setSearchingVehicles,
    setViolationType,
  });

  useEffect(() => {
    const controller = new AbortController();

    finesApi
      .list({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(data) ? data : data?.fines || data?.data || [];
        if (list.length > 0) {
          setFines(list);
          const firstActive = list.find((f) => f.is_active || f.isActive);
          if (firstActive) setViolationType(firstActive.violation_type || firstActive.type);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFines([]);
      });

    officersApi
      .list({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(data) ? data : data?.items || data?.data || [];
        setOfficers(list);
      })
      .catch(() => {
        if (!controller.signal.aborted) setOfficers([]);
      });

    return () => controller.abort();
  }, []);

  const loadViolations = useCallback(
    ({ signal }) =>
      violationsApi.list(
        {
          page,
          pageSize,
          type: typeFilter || undefined,
          officerId: officerFilter || undefined,
          from: fromDate || undefined,
          to: toDate || undefined,
          sort: 'created_at',
          dir: 'desc',
          q: debouncedListSearch || undefined,
        },
        { signal }
      ),
    [page, pageSize, typeFilter, officerFilter, fromDate, toDate, debouncedListSearch]
  );

  const {
    data: violationsRes,
    loading: loadingList,
    error: listError,
    refetch: refetchViolations,
  } = useFetch(loadViolations);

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
    } catch {
      setMatchedVehicles([]);
    } finally {
      setSearchingVehicles(false);
    }
  }, []);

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
        ...(ai.aiAssistedAccepted ? { ai_assisted: true } : {}),
      });

      if (ai.acceptedSuggestion && violationType !== ai.acceptedSuggestion.suggestedType) {
        aiApi
          .recordEvent('suggest', 'edited', {
            confidence: ai.acceptedSuggestion.confidence,
            suggestedType: violationType,
          })
          .catch(() => {});
      }

      toast.success(
        (t) => (
          <div className="flex items-center justify-between gap-3">
            <span>Violation recorded! Challan #{res.challan.challan_no}</span>
            <button
              type="button"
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

      setSelectedVehicle(null);
      setVehicleQuery('');
      setLocation('');
      setNotes('');
      ai.resetAiState();
      refetchViolations();
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to record violation'));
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-content tracking-tight">
          Violations &amp; Penalty Issuance
        </h1>
        <p className="text-xs sm:text-sm text-content-muted mt-0.5">
          Record moving and parking infractions, preview server-calculated fines, and track
          citations
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20 min-w-0">
          <ViolationRecordForm
            fines={fines}
            selectedVehicle={selectedVehicle}
            setSelectedVehicle={setSelectedVehicle}
            vehicleQuery={vehicleQuery}
            comboboxItems={comboboxItems}
            searchingVehicles={searchingVehicles}
            onVehicleSearch={handleVehicleSearch}
            violationType={violationType}
            onViolationTypeChange={(val) => {
              setViolationType(val);
              ai.setAiAssistedAccepted(false);
            }}
            location={location}
            setLocation={setLocation}
            notes={notes}
            setNotes={setNotes}
            submitting={submitting}
            onSubmit={handleRecordViolation}
            aiStatus={ai.aiStatus}
            scanningPlate={ai.scanningPlate}
            platePreviewUrl={ai.platePreviewUrl}
            plateAiResult={ai.plateAiResult}
            plateAiError={ai.plateAiError}
            lastPlateFile={ai.lastPlateFile}
            onPlateFileChange={ai.handlePlateFileChange}
            onRetryScan={ai.runPlateScan}
            onClearScan={ai.clearScan}
            unregisteredScannedPlate={ai.unregisteredScannedPlate}
            setUnregisteredScannedPlate={ai.setUnregisteredScannedPlate}
            showSuggestBox={ai.showSuggestBox}
            onToggleSuggestBox={() => {
              ai.setShowSuggestBox(!ai.showSuggestBox);
              ai.setSuggestError('');
            }}
            suggestDesc={ai.suggestDesc}
            setSuggestDesc={ai.setSuggestDesc}
            suggesting={ai.suggesting}
            suggestResult={ai.suggestResult}
            suggestError={ai.suggestError}
            onSuggest={ai.handleSuggestViolation}
            onUseSuggestion={ai.handleUseSuggestion}
            onIgnoreSuggestion={ai.handleIgnoreSuggestion}
          />
        </div>

        <div className="lg:col-span-7 space-y-4 min-w-0">
          <ViolationsFeedPanel
            fines={fines}
            officers={officers}
            violations={violationsRes?.items || []}
            total={violationsRes?.total || 0}
            page={page}
            setPage={setPage}
            pageSize={pageSize}
            setPageSize={setPageSize}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            officerFilter={officerFilter}
            setOfficerFilter={setOfficerFilter}
            fromDate={fromDate}
            setFromDate={setFromDate}
            toDate={toDate}
            setToDate={setToDate}
            listSearch={listSearch}
            setListSearch={setListSearch}
            loading={loadingList}
            error={listError}
            onRetry={refetchViolations}
          />
        </div>
      </div>
    </div>
  );
}
