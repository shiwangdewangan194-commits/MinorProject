import { useState, useEffect } from 'react';
import { healthApi } from '../api/health';
import { registerDbStatusListener } from '../api/http';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export function DbStatusBanner() {
  const [isDbDown, setIsDbDown] = useState(false);
  const [checking, setChecking] = useState(false);

  const checkHealth = async ({ signal } = {}) => {
    setChecking(true);
    try {
      const res = await healthApi.check({ signal });
      if (!signal?.aborted) {
        setIsDbDown(res.db === 'down');
      }
    } catch (err) {
      if (!err?.isCancelled && !signal?.aborted) {
        setIsDbDown(true);
      }
    } finally {
      if (!signal?.aborted) {
        setChecking(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    checkHealth({ signal: controller.signal });

    registerDbStatusListener((isDown) => {
      setIsDbDown(isDown);
    });

    const interval = setInterval(() => checkHealth({ signal: controller.signal }), 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  if (!isDbDown) return null;

  return (
    <div
      role="alert"
      className="bg-amber-500 text-navy-900 px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-between border-b border-amber-600 shadow-sm"
    >
      <div className="flex items-center gap-2.5">
        <span className="p-1 bg-amber-600 text-white rounded-md shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </span>
        <span>
          <strong className="font-semibold">Demo UI Mode (Degraded):</strong> Database is not
          connected. Check{' '}
          <code className="bg-amber-600/30 px-1 py-0.5 rounded font-mono text-xs">server/.env</code>{' '}
          and run{' '}
          <code className="bg-amber-600/30 px-1 py-0.5 rounded font-mono text-xs font-semibold">
            npm run migrate
          </code>
          .
        </span>
      </div>

      <button
        type="button"
        onClick={checkHealth}
        disabled={checking}
        className="inline-flex items-center gap-1.5 px-3 py-1 bg-navy-900 text-white rounded-lg text-xs font-semibold hover:bg-navy-800 disabled:opacity-50 transition shrink-0 ml-3"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
        <span>{checking ? 'Checking...' : 'Check Connection'}</span>
      </button>
    </div>
  );
}
