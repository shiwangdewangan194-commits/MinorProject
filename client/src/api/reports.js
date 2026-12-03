import http, { API_BASE_URL } from './http';

export const reportsApi = {
  getSummary: (params = {}, options = {}) => http.get('/reports/summary', { params, ...options }),
  getExportUrl: ({ type = 'challans', from, to }) => {
    const searchParams = new URLSearchParams({ type });
    if (from) searchParams.set('from', from);
    if (to) searchParams.set('to', to);
    return `${API_BASE_URL}/reports/export.csv?${searchParams.toString()}`;
  },
};
