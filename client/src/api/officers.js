import http from './http';

export const officersApi = {
  list: (options = {}) => http.get('/officers', options),
  create: (data, options = {}) => http.post('/officers', data, options),
  updateZone: (id, zone, options = {}) => http.put(`/officers/${id}/zone`, { zone }, options),
  delete: (id, options = {}) => http.delete(`/officers/${id}`, options),
};
