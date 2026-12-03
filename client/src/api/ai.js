import http from './http';

export const aiApi = {
  getStatus: (options = {}) => http.get('/ai/status', options),

  readPlate: (file, options = {}) => {
    const formData = new FormData();
    formData.append('image', file);
    return http.post('/ai/plate-read', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      ...options,
    });
  },

  suggestViolation: (description, options = {}) =>
    http.post('/ai/suggest-violation', { description }, options),

  recordEvent: (type, outcome, { confidence = null, suggestedType = null } = {}, options = {}) =>
    http.post('/ai/events', { type, outcome, confidence, suggestedType }, options),

  getInsights: ({ refresh = false, days = 30 } = {}, options = {}) =>
    http.get('/ai/insights', {
      params: {
        ...(refresh ? { refresh: 'true' } : {}),
        days,
      },
      ...options,
    }),

  getMetrics: (options = {}) => http.get('/ai/metrics', options),

  getSummary: (options = {}) => http.get('/ai/summary', options),

  chat: ({ message, history = [], context = {} }, options = {}) =>
    http.post('/ai/chat', { message, history, context }, options),

  getVehicleRisk: (id, options = {}) => http.get(`/ai/vehicle-risk/${id}`, options),
};
