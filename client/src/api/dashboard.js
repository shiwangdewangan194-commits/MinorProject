import http from './http';

export const dashboardApi = {
  getStats: (options = {}) => http.get('/dashboard/stats', options),
};

export default dashboardApi;
