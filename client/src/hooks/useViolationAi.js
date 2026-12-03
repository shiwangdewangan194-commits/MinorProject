import { useState, useEffect, useCallback } from 'react';
import { aiApi } from '../api/ai';
import { vehiclesApi } from '../api/vehicles';
import { getApiErrorMessage } from '../api/http';

export function useViolationAi({
  setVehicleQuery,
  setMatchedVehicles,
  setSelectedVehicle,
  setSearchingVehicles,
  setViolationType,
}) {
  const [aiStatus, setAiStatus] = useState({ enabled: false, message: '' });
  const [scanningPlate, setScanningPlate] = useState(false);
  const [platePreviewUrl, setPlatePreviewUrl] = useState('');
  const [plateAiResult, setPlateAiResult] = useState(null);
  const [plateAiError, setPlateAiError] = useState('');
  const [lastPlateFile, setLastPlateFile] = useState(null);
  const [unregisteredScannedPlate, setUnregisteredScannedPlate] = useState('');

  const [showSuggestBox, setShowSuggestBox] = useState(false);
  const [suggestDesc, setSuggestDesc] = useState('');
  const [suggesting, setSuggesting] = useState(false);
  const [suggestResult, setSuggestResult] = useState(null);
  const [suggestError, setSuggestError] = useState('');
  const [aiAssistedAccepted, setAiAssistedAccepted] = useState(false);
  const [acceptedSuggestion, setAcceptedSuggestion] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    aiApi
      .getStatus({ signal: controller.signal })
      .then((status) => {
        if (!controller.signal.aborted) {
          setAiStatus(
            status || {
              enabled: false,
              message: 'AI assistance is not configured. You can still enter details manually.',
            }
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAiStatus({
            enabled: false,
            message: 'AI assistance is not configured. You can still enter details manually.',
          });
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (platePreviewUrl) URL.revokeObjectURL(platePreviewUrl);
    };
  }, [platePreviewUrl]);

  const clearScan = useCallback(() => {
    if (platePreviewUrl) URL.revokeObjectURL(platePreviewUrl);
    setPlatePreviewUrl('');
    setPlateAiResult(null);
    setPlateAiError('');
    setUnregisteredScannedPlate('');
  }, [platePreviewUrl]);

  const resetAiState = useCallback(() => {
    clearScan();
    setSuggestResult(null);
    setSuggestDesc('');
    setShowSuggestBox(false);
    setAiAssistedAccepted(false);
    setAcceptedSuggestion(null);
  }, [clearScan]);

  const runPlateScan = async (file) => {
    if (!file) return;
    setLastPlateFile(file);
    if (platePreviewUrl) URL.revokeObjectURL(platePreviewUrl);
    setPlatePreviewUrl(URL.createObjectURL(file));
    setScanningPlate(true);
    setPlateAiError('');
    setPlateAiResult(null);
    setUnregisteredScannedPlate('');

    try {
      const res = await aiApi.readPlate(file);
      setPlateAiResult(res);
      if (res?.plate) {
        setVehicleQuery(res.plate);
        setSearchingVehicles(true);
        try {
          const searchRes = await vehiclesApi.list({ q: res.plate, pageSize: 6 });
          const items = searchRes?.items || [];
          setMatchedVehicles(items);
          const exact = items.find((v) => v.plate_no === res.plate);
          if (exact) {
            setSelectedVehicle(exact);
          } else {
            setSelectedVehicle(null);
            setUnregisteredScannedPlate(res.plate);
          }
        } catch {
          setMatchedVehicles([]);
        } finally {
          setSearchingVehicles(false);
        }
      }
    } catch (err) {
      setPlateAiError(
        getApiErrorMessage(err, 'Could not read plate from photo. Please enter it manually.')
      );
    } finally {
      setScanningPlate(false);
    }
  };

  const handleSuggestViolation = async () => {
    if (suggestDesc.trim().length < 3) {
      setSuggestError('Please enter at least 3 characters describing the incident.');
      return;
    }
    setSuggesting(true);
    setSuggestError('');
    setSuggestResult(null);
    try {
      const res = await aiApi.suggestViolation(suggestDesc.trim());
      setSuggestResult(res);
    } catch (err) {
      setSuggestError(
        getApiErrorMessage(err, 'AI suggestion failed. Please choose a violation type manually.')
      );
    } finally {
      setSuggesting(false);
    }
  };

  const handleUseSuggestion = () => {
    if (!suggestResult?.violationType) return;
    setViolationType(suggestResult.violationType);
    setAiAssistedAccepted(true);
    setAcceptedSuggestion({
      suggestedType: suggestResult.violationType,
      confidence: suggestResult.confidence ?? null,
    });
    aiApi
      .recordEvent('suggest', 'accepted', {
        confidence: suggestResult.confidence ?? null,
        suggestedType: suggestResult.violationType,
      })
      .catch(() => {});
    setShowSuggestBox(false);
  };

  const handleIgnoreSuggestion = () => {
    aiApi
      .recordEvent('suggest', 'rejected', {
        confidence: suggestResult?.confidence ?? null,
        suggestedType: suggestResult?.violationType ?? null,
      })
      .catch(() => {});
    setSuggestResult(null);
    setShowSuggestBox(false);
  };

  return {
    aiStatus,
    scanningPlate,
    platePreviewUrl,
    plateAiResult,
    plateAiError,
    lastPlateFile,
    unregisteredScannedPlate,
    setUnregisteredScannedPlate,
    showSuggestBox,
    setShowSuggestBox,
    suggestDesc,
    setSuggestDesc,
    suggesting,
    suggestResult,
    suggestError,
    setSuggestError,
    aiAssistedAccepted,
    setAiAssistedAccepted,
    acceptedSuggestion,
    runPlateScan,
    handlePlateFileChange: (e) => {
      const file = e.target.files?.[0];
      if (file) runPlateScan(file);
      e.target.value = '';
    },
    handleSuggestViolation,
    handleUseSuggestion,
    handleIgnoreSuggestion,
    clearScan,
    resetAiState,
  };
}
