import http from './http';

export const officersApi = {
  list: () => http.get('/officers'),
  create: (data) => http.post('/officers', data),
  updateZone: (id, zone) => http.put(`/officers/${id}/zone`, { zone }),
  delete: (id) => http.delete(`/officers/${id}`),
};
