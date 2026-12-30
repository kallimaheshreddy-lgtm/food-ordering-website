const { AppError, asyncHandler } = require('../middleware/errorHandler');
const foodModel = require('../models/foodModel');
const reviewModel = require('../models/reviewModel');

const listFoods = asyncHandler(async (req, res) => {
  const items = await foodModel.list({
    search: req.query.search || '',
    category: req.query.category || '',
    isVeg: req.query.isVeg,
    popular: req.query.popular,
    bestseller: req.query.bestseller,
    minPrice: req.query.minPrice,
    maxPrice: req.query.maxPrice,
    minRating: req.query.minRating,
    sort: req.query.sort || 'popular',
    limit: req.query.limit || 60,
    offset: req.query.offset || 0,
  });
  res.json({ success: true, count: items.length, data: items });
});

const getFoodById = asyncHandler(async (req, res) => {
  const idOrSlug = req.params.id;
  const item = /^\d+$/.test(idOrSlug)
    ? await foodModel.findById(Number(idOrSlug))
    : await foodModel.findBySlug(idOrSlug);

  if (!item) {
    throw new AppError('Dish not found.', 404);
  }

  const [reviews, related] = await Promise.all([
    reviewModel.listPublic({ foodItemId: item.id, limit: 20 }),
    foodModel.list({ category: item.category_id, limit: 5 }),
  ]);

  res.json({
    success: true,
    data: {
      ...item,
      reviews,
      related: related.filter((r) => r.id !== item.id).slice(0, 4),
    },
  });
});

module.exports = { listFoods, getFoodById };
