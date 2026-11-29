import http from './http';

export const adminApi = {
  resetDemoData: (confirmation = 'RESET') => http.post('/admin/reset', { confirmation }),
};

export default adminApi;
