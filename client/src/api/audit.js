import http from './http';

export const auditApi = {
  list: (params = {}, options = {}) => http.get('/audit', { params, ...options }),
};
