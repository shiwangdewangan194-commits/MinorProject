import http from './http';

export const authApi = {
  me: (options = {}) => http.get('/auth/me', options),
  getMe: (options = {}) => http.get('/auth/me', options),
  login: (credentials, options = {}) => http.post('/auth/login', credentials, options),
  logout: (options = {}) => http.post('/auth/logout', {}, options),
  changePassword: (data, options = {}) => http.post('/auth/change-password', data, options),
};

export default authApi;
