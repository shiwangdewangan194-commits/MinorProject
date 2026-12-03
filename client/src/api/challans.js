import http from './http';

export const challansApi = {
  list: (params = {}, options = {}) => http.get('/challans', { params, ...options }),
  getById: (id, options = {}) => http.get(`/challans/${id}`, options),
  pay: (id, options = {}) => http.post(`/challans/${id}/pay`, {}, options),
  bulkPay: (ids, options = {}) => http.post('/challans/bulk-pay', { ids }, options),
};
