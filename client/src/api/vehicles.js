import http from './http';

export const vehiclesApi = {
  list: (params = {}) => http.get('/vehicles', { params }),
  getById: (id) => http.get(`/vehicles/${id}`),
  getHistory: (id) => http.get(`/vehicles/${id}/history`),
  create: (data) => http.post('/vehicles', data),
  update: (id, data) => http.put(`/vehicles/${id}`, data),
  archive: (id) => http.post(`/vehicles/${id}/archive`),
  restore: (id) => http.post(`/vehicles/${id}/restore`),
  delete: (id) => http.delete(`/vehicles/${id}`),
};
