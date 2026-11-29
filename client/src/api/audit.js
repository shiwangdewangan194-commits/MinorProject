import http from './http';

export const auditApi = {
  list: (params = {}) => http.get('/audit', { params }),
};
