import http from './http';

export const notificationsApi = {
  getCounts: () => http.get('/notifications'),
};
