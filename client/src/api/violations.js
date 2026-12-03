import http from './http';

export const violationsApi = {
  list: (params = {}, options = {}) => http.get('/violations', { params, ...options }),
  record: (data, options = {}) => http.post('/violations', data, options),
};
