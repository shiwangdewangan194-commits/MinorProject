import http from './http';

export const challansApi = {
  list: (params = {}) => http.get('/challans', { params }),
  getById: (id) => http.get(`/challans/${id}`),
  pay: (id) => http.post(`/challans/${id}/pay`),
  bulkPay: (ids) => http.post('/challans/bulk-pay', { ids }),
};
