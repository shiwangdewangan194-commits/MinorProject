import http from './http';

export const finesApi = {
  list: (options = {}) => http.get('/fines', options),
  update: (type, data, options = {}) =>
    http.put(`/fines/${encodeURIComponent(type)}`, data, options),
};
