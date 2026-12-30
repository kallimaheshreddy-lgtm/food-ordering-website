import api from './api';

export const orderService = {
  sendOtp: (payload) => api.post('/orders/otp/send', payload).then((r) => r.data),
  verifyOtp: (payload) => api.post('/orders/otp/verify', payload).then((r) => r.data),
  placeOrder: (payload) => api.post('/orders', payload).then((r) => r.data),
  getMyOrders: () => api.get('/orders').then((r) => r.data.data),
  getOrder: (id) => api.get(`/orders/${id}`).then((r) => r.data.data),
  trackOrder: (orderNumber) => api.get(`/orders/track/${encodeURIComponent(orderNumber)}`).then((r) => r.data.data),
  cancelOrder: (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};
