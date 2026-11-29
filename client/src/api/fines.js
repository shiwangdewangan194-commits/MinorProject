import http from './http';

export const finesApi = {
  list: () => http.get('/fines'),
  update: (type, data) => http.put(`/fines/${encodeURIComponent(type)}`, data),
};
