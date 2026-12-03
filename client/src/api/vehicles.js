import http from './http';

export const vehiclesApi = {
  list: (params = {}, options = {}) => http.get('/vehicles', { params, ...options }),
  getById: (id, options = {}) => http.get(`/vehicles/${id}`, options),
  getHistory: (id, options = {}) => http.get(`/vehicles/${id}/history`, options),
  create: (data, options = {}) => http.post('/vehicles', data, options),
  update: (id, data, options = {}) => http.put(`/vehicles/${id}`, data, options),
  archive: (id, options = {}) => http.post(`/vehicles/${id}/archive`, {}, options),
  restore: (id, options = {}) => http.post(`/vehicles/${id}/restore`, {}, options),
  delete: (id, options = {}) => http.delete(`/vehicles/${id}`, options),
};
