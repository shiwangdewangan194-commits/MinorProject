import http from './http';

export const violationsApi = {
  list: (params = {}) => http.get('/violations', { params }),
  record: (data) => http.post('/violations', data),
};
