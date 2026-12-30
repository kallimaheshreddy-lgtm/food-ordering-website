import api from './api';

export const reviewService = {
  list: (params = {}) => api.get('/reviews', { params }).then((r) => r.data.data),
  create: (payload) => api.post('/reviews', payload).then((r) => r.data),
};
