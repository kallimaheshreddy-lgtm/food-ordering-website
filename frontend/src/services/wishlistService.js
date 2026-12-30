import api from './api';

export const wishlistService = {
  list: () => api.get('/wishlist').then((r) => r.data.data),
  listIds: () => api.get('/wishlist/ids').then((r) => r.data.data),
  add: (foodItemId) => api.post(`/wishlist/${foodItemId}`).then((r) => r.data),
  remove: (foodItemId) => api.delete(`/wishlist/${foodItemId}`).then((r) => r.data),
};
