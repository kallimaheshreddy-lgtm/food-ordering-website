import api from './api';

export const catalogService = {
  getCategories: () => api.get('/categories').then((r) => r.data.data),
  getFoods: (params = {}) => api.get('/foods', { params }).then((r) => r.data.data),
  getFoodDetail: (idOrSlug) => api.get(`/foods/${idOrSlug}`).then((r) => r.data.data),
  getCoupons: () => api.get('/coupons').then((r) => r.data.data),
  validateCoupon: (code, subtotal) =>
    api.post('/coupons/validate', { code, subtotal }).then((r) => r.data),
};
