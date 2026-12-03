import { useState, useEffect, useCallback } from 'react';

/**
 * Shared data fetching hook with automatic AbortController cancellation
 * on unmount or query change, unified loading/error state, and refetch trigger.
 */
export function useFetch(queryFn, { enabled = true, initialData = null } = {}) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const refetch = useCallback(() => {
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    Promise.resolve(queryFn({ signal: controller.signal }))
      .then((result) => {
        if (!active || controller.signal.aborted) return;
        setData(result);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || controller.signal.aborted || err?.isCancelled) return;
        setError(err);
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [queryFn, enabled, reloadTick]);

  return { data, loading, error, refetch, setData };
}
