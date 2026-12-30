import api from './api';

export const adminService = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data.data),

  listFoods: (params = {}) => api.get('/admin/foods', { params }).then((r) => r.data.data),
  createFood: (payload) => api.post('/admin/foods', payload).then((r) => r.data),
  updateFood: (id, payload) => api.put(`/admin/foods/${id}`, payload).then((r) => r.data),
  deleteFood: (id) => api.delete(`/admin/foods/${id}`).then((r) => r.data),

  listCategories: () => api.get('/admin/categories').then((r) => r.data.data),
  createCategory: (payload) => api.post('/admin/categories', payload).then((r) => r.data),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`).then((r) => r.data),

  listOrders: (params = {}) => api.get('/admin/orders', { params }).then((r) => r.data.data),
  updateOrderStatus: (id, status, reason) =>
    api.patch(`/admin/orders/${id}/status`, { status, reason }).then((r) => r.data),

  listCoupons: () => api.get('/admin/coupons').then((r) => r.data.data),
  createCoupon: (payload) => api.post('/admin/coupons', payload).then((r) => r.data),
  updateCoupon: (id, payload) => api.put(`/admin/coupons/${id}`, payload).then((r) => r.data),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),

  listUsers: (params = {}) => api.get('/admin/users', { params }).then((r) => r.data.data),
  toggleUserStatus: (id, isActive) =>
    api.patch(`/admin/users/${id}/status`, { isActive }).then((r) => r.data),

  listReviews: () => api.get('/admin/reviews').then((r) => r.data.data),
  updateReview: (id, payload) => api.patch(`/admin/reviews/${id}`, payload).then((r) => r.data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`).then((r) => r.data),
};
