import http from './http';

export const notificationsApi = {
  getCounts: (options = {}) => http.get('/notifications', options),
};
