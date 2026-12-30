import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { wishlistService } from '../services/wishlistService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [ids, setIds] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) {
      setIds([]);
      return;
    }
    wishlistService
      .listIds()
      .then((list) => setIds(Array.isArray(list) ? list : []))
      .catch(() => {});
  }, [isAuthenticated]);

  const isWishlisted = useCallback((foodItemId) => ids.includes(Number(foodItemId)), [ids]);

  const toggleWishlist = useCallback(
    async (foodItemId, foodName = 'Dish') => {
      if (!isAuthenticated) {
        showToast('Please sign in to save dishes to your wishlist.', 'info');
        return false;
      }
      const numericId = Number(foodItemId);
      const currentlySaved = ids.includes(numericId);
      try {
        if (currentlySaved) {
          const res = await wishlistService.remove(numericId);
          setIds(res.data || ids.filter((id) => id !== numericId));
          showToast(`${foodName} removed from wishlist.`, 'info');
        } else {
          const res = await wishlistService.add(numericId);
          setIds(res.data || [...ids, numericId]);
          showToast(`${foodName} saved to your wishlist.`);
        }
        return !currentlySaved;
      } catch (err) {
        showToast(err.message, 'error');
        return currentlySaved;
      }
    },
    [isAuthenticated, ids, showToast]
  );

  return (
    <WishlistContext.Provider value={{ wishlistIds: ids, isWishlisted, toggleWishlist, wishlistCount: ids.length }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
