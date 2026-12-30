import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { cartService } from '../services/cartService';
import { catalogService } from '../services/catalogService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const CART_STORAGE_KEY = 'foodie_hub_cart_items';
const COUPON_STORAGE_KEY = 'foodie_hub_cart_coupon';
const DELIVERY_FEE = 40;
const FREE_DELIVERY_THRESHOLD = 499;

function readStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredCoupon() {
  try {
    const raw = localStorage.getItem(COUPON_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function normalizeFoodToCartItem(food, quantity = 1) {
  return {
    food_item_id: food.food_item_id || food.id,
    name: food.name,
    slug: food.slug,
    price: Number(food.price),
    original_price: food.original_price ? Number(food.original_price) : null,
    image_url: food.image_url,
    is_veg: Boolean(food.is_veg),
    serving_size: food.serving_size || '1 Serving',
    category_name: food.category_name || '',
    quantity,
  };
}

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState(() => readStoredCart());
  const [coupon, setCoupon] = useState(() => readStoredCoupon());
  const [syncing, setSyncing] = useState(false);
  const wasAuthenticatedRef = useRef(false);

  // Persist locally so cart always survives page refresh
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      if (coupon) localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(COUPON_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, [coupon]);

  // Sync guest cart with MySQL database upon sign-in
  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated && !wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = true;
      const localItems = readStoredCart();
      setSyncing(true);
      const syncPromise = localItems.length
        ? cartService.syncCart(
            localItems.map((i) => ({ foodItemId: i.food_item_id, quantity: i.quantity }))
          )
        : cartService.getCart().then((data) => ({ data }));

      syncPromise
        .then((res) => {
          const serverItems = res?.data?.items || [];
          setItems(serverItems.map((row) => normalizeFoodToCartItem(row, row.quantity)));
        })
        .catch(() => {
          // Retain local items cleanly if API temporarily unreachable
        })
        .finally(() => setSyncing(false));
    } else if (!isAuthenticated && wasAuthenticatedRef.current) {
      wasAuthenticatedRef.current = false;
    }
  }, [isAuthenticated, authLoading]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0),
    [items]
  );

  const deliveryCharge = useMemo(() => {
    if (subtotal <= 0) return 0;
    return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  }, [subtotal]);

  const discountAmount = useMemo(() => {
    if (!coupon || subtotal <= 0) return 0;
    if (subtotal < Number(coupon.min_order_amount || 0)) return 0;
    let discount =
      coupon.discount_type === 'percentage'
        ? (subtotal * Number(coupon.discount_value)) / 100
        : Number(coupon.discount_value);
    if (coupon.max_discount_amount) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
    return Math.round(Math.min(discount, subtotal) * 100) / 100;
  }, [coupon, subtotal]);

  const grandTotal = useMemo(
    () => Math.max(Math.round((subtotal + deliveryCharge - discountAmount) * 100) / 100, 0),
    [subtotal, deliveryCharge, discountAmount]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.quantity), 0),
    [items]
  );

  const addToCart = useCallback(
    async (food, quantity = 1) => {
      const normalized = normalizeFoodToCartItem(food, quantity);
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.food_item_id === normalized.food_item_id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(next[idx].quantity + quantity, 25) };
          return next;
        }
        return [normalized, ...prev];
      });
      showToast(`${food.name} added to cart.`);

      if (isAuthenticated) {
        try {
          const res = await cartService.addItem(normalized.food_item_id, quantity);
          setItems(res.data.items.map((row) => normalizeFoodToCartItem(row, row.quantity)));
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    },
    [isAuthenticated, showToast]
  );

  const updateQuantity = useCallback(
    async (foodItemId, nextQuantity) => {
      const qty = Math.min(Math.max(Number(nextQuantity), 0), 25);
      setItems((prev) => {
        if (qty <= 0) return prev.filter((i) => i.food_item_id !== foodItemId);
        return prev.map((i) => (i.food_item_id === foodItemId ? { ...i, quantity: qty } : i));
      });

      if (isAuthenticated) {
        try {
          const res = await cartService.updateItem(foodItemId, qty);
          setItems(res.data.items.map((row) => normalizeFoodToCartItem(row, row.quantity)));
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    },
    [isAuthenticated, showToast]
  );

  const removeFromCart = useCallback(
    async (foodItemId) => {
      setItems((prev) => prev.filter((i) => i.food_item_id !== foodItemId));
      showToast('Item removed from cart.', 'info');
      if (isAuthenticated) {
        try {
          const res = await cartService.removeItem(foodItemId);
          setItems(res.data.items.map((row) => normalizeFoodToCartItem(row, row.quantity)));
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    },
    [isAuthenticated, showToast]
  );

  const clearCart = useCallback(
    async (silent = false) => {
      setItems([]);
      setCoupon(null);
      if (!silent) showToast('Cart cleared.', 'info');
      if (isAuthenticated) {
        try {
          await cartService.clearCart();
        } catch {
          // ignore
        }
      }
    },
    [isAuthenticated, showToast]
  );

  const applyCoupon = useCallback(
    async (code) => {
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode) throw new Error('Please enter a coupon code.');
      const res = await catalogService.validateCoupon(cleanCode, subtotal);
      setCoupon({
        ...res.data.coupon,
        min_order_amount: res.data.coupon.min_order_amount || 0,
        max_discount_amount: res.data.discountAmount,
        _validatedDiscount: res.data.discountAmount,
      });
      // Store full metadata fetched from active coupons list if available
      catalogService
        .getCoupons()
        .then((list) => {
          const match = list.find((c) => c.code === cleanCode);
          if (match) setCoupon(match);
        })
        .catch(() => {});
      showToast(res.message);
      return res;
    },
    [subtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setCoupon(null);
    showToast('Coupon removed.', 'info');
  }, [showToast]);

  const getItemQuantity = useCallback(
    (foodItemId) => items.find((i) => i.food_item_id === foodItemId)?.quantity || 0,
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        deliveryCharge,
        freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
        amountForFreeDelivery: Math.max(FREE_DELIVERY_THRESHOLD - subtotal, 0),
        coupon,
        discountAmount,
        grandTotal,
        syncing,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
