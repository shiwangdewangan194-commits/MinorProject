import http from './http';

export const reportsApi = {
  getSummary: (params = {}, options = {}) => http.get('/reports/summary', { params, ...options }),
  getExportUrl: ({ type = 'challans', from, to }) => {
    const searchParams = new URLSearchParams({ type });
    if (from) searchParams.set('from', from);
    if (to) searchParams.set('to', to);
    return `/api/reports/export.csv?${searchParams.toString()}`;
  },
};
