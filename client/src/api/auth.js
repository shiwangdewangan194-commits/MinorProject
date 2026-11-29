import http from './http';

export const authApi = {
  me: () => http.get('/auth/me'),
  getMe: () => http.get('/auth/me'),
  login: (credentials) => http.post('/auth/login', credentials),
  logout: () => http.post('/auth/logout'),
  changePassword: (data) => http.post('/auth/change-password', data),
};

export default authApi;
