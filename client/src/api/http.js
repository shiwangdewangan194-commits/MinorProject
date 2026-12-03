import axios from 'axios';

let currentCsrfToken = null;
let onDbUnavailableCallback = null;

export class ApiError extends Error {
  constructor({
    code = 'ERROR',
    message = 'An unexpected error occurred.',
    status = 0,
    field = null,
    details = null,
    isCancelled = false,
  } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.field = field;
    this.details = details;
    this.isCancelled = isCancelled;
  }
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (
    axios.isCancel?.(error) ||
    error?.code === 'ERR_CANCELED' ||
    error?.name === 'CanceledError' ||
    error?.name === 'AbortError'
  ) {
    return new ApiError({
      code: 'REQUEST_CANCELLED',
      message: 'Request cancelled.',
      status: 0,
      isCancelled: true,
    });
  }

  const status = Number(error?.response?.status || 0);
  const data = error?.response?.data;

  if (data && typeof data === 'object') {
    return new ApiError({
      code: data.error || data.code || (status >= 500 ? 'SERVER_ERROR' : 'REQUEST_ERROR'),
      message: data.message || error?.message || 'Request failed. Please try again.',
      status,
      field: data.field || null,
      details: data.details ?? null,
    });
  }

  if (status === 403) {
    return new ApiError({
      code: 'FORBIDDEN',
      message: 'You do not have permission to perform this action, or your security token expired.',
      status: 403,
    });
  }

  if (status === 0 || error?.code === 'ERR_NETWORK') {
    return new ApiError({
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the server. Please check your connection and retry.',
      status: 0,
    });
  }

  return new ApiError({
    code: 'ERROR',
    message: error?.message || 'An unexpected error occurred.',
    status,
  });
}

export function getApiErrorMessage(err, fallback = 'An unexpected error occurred.') {
  if (!err) return fallback;
  if (err instanceof ApiError) return err.message || fallback;
  return err?.response?.data?.message || err?.message || fallback;
}

export function getApiFieldErrors(err) {
  const map = {};
  if (!err) return map;

  const details = err instanceof ApiError ? err.details : err?.response?.data?.details;
  const singleField = err instanceof ApiError ? err.field : err?.response?.data?.field;
  const msg = getApiErrorMessage(err, '');

  if (Array.isArray(details)) {
    for (const item of details) {
      if (item?.field && (item.message || item.msg)) {
        map[item.field] = item.message || item.msg;
      }
    }
  } else if (details && typeof details === 'object') {
    for (const [key, val] of Object.entries(details)) {
      if (typeof val === 'string') {
        map[key] = val;
      }
    }
  }

  if (singleField && msg && !map[singleField]) {
    map[singleField] = msg;
  }
  return map;
}

export function setHttpCsrfToken(token) {
  currentCsrfToken = token;
}

export function registerDbStatusListener(callback) {
  onDbUnavailableCallback = callback;
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');

export { API_BASE_URL };

const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: attach CSRF token to state-mutating requests
http.interceptors.request.use(
  (config) => {
    if (
      currentCsrfToken &&
      ['post', 'put', 'delete', 'patch'].includes(config.method?.toLowerCase())
    ) {
      config.headers['X-CSRF-Token'] = currentCsrfToken;
    }
    return config;
  },
  (error) => Promise.reject(normalizeApiError(error))
);

// Response Interceptor: unwrap data and reject with normalized ApiError
http.interceptors.response.use(
  (response) => {
    if (onDbUnavailableCallback) {
      onDbUnavailableCallback(false);
    }
    return response.data;
  },
  (error) => {
    const normalized = normalizeApiError(error);

    if (normalized.isCancelled) {
      return Promise.reject(normalized);
    }

    if (normalized.status === 503 || normalized.code === 'DB_UNAVAILABLE') {
      if (onDbUnavailableCallback) {
        onDbUnavailableCallback(true, normalized.message);
      }
    }

    // Only a missing/expired session should force a re-login. Other 401s (for example
    // INVALID_PASSWORD or INVALID_CREDENTIALS) are normal form errors shown inline.
    const isSessionExpired =
      normalized.status === 401 &&
      (normalized.code === 'UNAUTHORIZED' || normalized.code === 'UNAUTHENTICATED');

    if (isSessionExpired && !window.location.pathname.startsWith('/login')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }

    return Promise.reject(normalized);
  }
);

export default http;
