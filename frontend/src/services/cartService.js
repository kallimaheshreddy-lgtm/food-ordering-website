import api from './api';

export const cartService = {
  getCart: (coupon) =>
    api.get('/cart', { params: coupon ? { coupon } : {} }).then((r) => r.data.data),
  addItem: (foodItemId, quantity = 1) =>
    api.post('/cart/items', { foodItemId, quantity }).then((r) => r.data),
  updateItem: (foodItemId, quantity) =>
    api.put(`/cart/items/${foodItemId}`, { quantity }).then((r) => r.data),
  removeItem: (foodItemId) =>
    api.delete(`/cart/items/${foodItemId}`).then((r) => r.data),
  syncCart: (items) => api.post('/cart/sync', { items }).then((r) => r.data),
  clearCart: () => api.delete('/cart').then((r) => r.data),
};
