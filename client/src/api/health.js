import http from './http';

export const healthApi = {
  check: (options = {}) => http.get('/health', options),
};

export default healthApi;
