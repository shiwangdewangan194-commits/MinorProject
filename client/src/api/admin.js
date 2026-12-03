import http from './http';

export const adminApi = {
  resetDemoData: (confirmation = 'RESET', options = {}) =>
    http.post('/admin/reset', { confirmation }, options),
};

export default adminApi;
