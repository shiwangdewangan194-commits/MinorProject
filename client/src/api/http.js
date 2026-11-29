import axios from 'axios';

let currentCsrfToken = null;
let onDbUnavailableCallback = null;

export function setHttpCsrfToken(token) {
  currentCsrfToken = token;
}

export function registerDbStatusListener(callback) {
  onDbUnavailableCallback = callback;
}

const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: attach CSRF token to state-mutating requests
http.interceptors.request.use(
  (config) => {
    if (currentCsrfToken && ['post', 'put', 'delete', 'patch'].includes(config.method?.toLowerCase())) {
      config.headers['X-CSRF-Token'] = currentCsrfToken;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: unwrap response body and handle 401, 403, 503
http.interceptors.response.use(
  (response) => {
    // If request succeeded and DB was previously flagged down, signal healthy
    if (onDbUnavailableCallback) {
      onDbUnavailableCallback(false);
    }
    return response.data;
  },
  (error) => {
    const status = error.response?.status;
    const errorData = error.response?.data;

    // 503 DB_UNAVAILABLE handling
    if (status === 503 || errorData?.error === 'DB_UNAVAILABLE') {
      if (onDbUnavailableCallback) {
        onDbUnavailableCallback(true, errorData?.message);
      }
    }

    // 401 Unauthorized handling (skip if on login page itself)
    if (status === 401 && !window.location.pathname.startsWith('/login')) {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.href = `/login?next=${next}`;
    }

    return Promise.reject(error);
  }
);

export default http;
