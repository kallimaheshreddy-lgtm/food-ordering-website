const { AppError, asyncHandler } = require('../middleware/errorHandler');
const wishlistModel = require('../models/wishlistModel');
const foodModel = require('../models/foodModel');

const getWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistModel.listByUser(req.user.id);
  res.json({ success: true, data: items });
});

const getWishlistIds = asyncHandler(async (req, res) => {
  const ids = await wishlistModel.listIdsByUser(req.user.id);
  res.json({ success: true, data: ids });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const foodItemId = Number(req.params.foodItemId || req.body.foodItemId);
  const food = await foodModel.findById(foodItemId);
  if (!food) throw new AppError('Dish not found.', 404);
  const ids = await wishlistModel.add(req.user.id, foodItemId);
  res.status(201).json({
    success: true,
    message: `${food.name} saved to your wishlist.`,
    data: ids,
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const foodItemId = Number(req.params.foodItemId);
  const ids = await wishlistModel.remove(req.user.id, foodItemId);
  res.json({
    success: true,
    message: 'Removed from your wishlist.',
    data: ids,
  });
});

module.exports = { getWishlist, getWishlistIds, addToWishlist, removeFromWishlist };
