const { AppError, asyncHandler } = require('../middleware/errorHandler');
const cartModel = require('../models/cartModel');
const foodModel = require('../models/foodModel');
const { calculateTotals } = require('../services/pricingService');

async function buildCartResponse(userId, couponCode = null) {
  const items = await cartModel.getByUser(userId);
  let couponError = null;
  let summary;
  try {
    summary = await calculateTotals(items, couponCode);
  } catch (err) {
    couponError = err.message;
    summary = await calculateTotals(items, null);
  }
  return { items, summary, ...(couponError ? { couponError } : {}) };
}

const getCart = asyncHandler(async (req, res) => {
  const data = await buildCartResponse(req.user.id, req.query.coupon || null);
  res.json({ success: true, data });
});

const addToCart = asyncHandler(async (req, res) => {
  const { foodItemId, quantity = 1 } = req.body;
  const food = await foodModel.findById(Number(foodItemId));
  if (!food || !food.is_available) {
    throw new AppError('This dish is currently unavailable.', 404);
  }
  await cartModel.upsertItem(req.user.id, food.id, Math.min(Math.max(Number(quantity), 1), 25));
  const data = await buildCartResponse(req.user.id);
  res.status(201).json({
    success: true,
    message: `${food.name} added to your cart.`,
    data,
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const foodItemId = Number(req.params.foodItemId);
  const { quantity } = req.body;
  await cartModel.setItemQuantity(req.user.id, foodItemId, Number(quantity));
  const data = await buildCartResponse(req.user.id);
  res.json({ success: true, message: 'Cart updated.', data });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const foodItemId = Number(req.params.foodItemId);
  await cartModel.removeItem(req.user.id, foodItemId);
  const data = await buildCartResponse(req.user.id);
  res.json({ success: true, message: 'Item removed from cart.', data });
});

const clearCart = asyncHandler(async (req, res) => {
  await cartModel.clearCart(req.user.id);
  const data = await buildCartResponse(req.user.id);
  res.json({ success: true, message: 'Cart cleared.', data });
});

const syncCart = asyncHandler(async (req, res) => {
  const incoming = Array.isArray(req.body.items) ? req.body.items : [];
  for (const item of incoming) {
    const id = Number(item.foodItemId || item.food_item_id);
    const qty = Math.min(Math.max(Number(item.quantity) || 0, 0), 25);
    if (!id || qty <= 0) continue;
    const food = await foodModel.findById(id);
    if (food && food.is_available) {
      await cartModel.upsertItem(req.user.id, food.id, qty);
    }
  }
  const data = await buildCartResponse(req.user.id);
  res.json({ success: true, message: 'Cart synced with your account.', data });
});

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart, syncCart };
