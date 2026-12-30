const { asyncHandler } = require('../middleware/errorHandler');
const reviewModel = require('../models/reviewModel');
const foodModel = require('../models/foodModel');

const listReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewModel.listPublic({
    foodItemId: req.query.foodItemId ? Number(req.query.foodItemId) : null,
    featured: req.query.featured === 'true' || req.query.featured === '1',
    limit: req.query.limit || 12,
  });
  res.json({ success: true, data: reviews });
});

const createReview = asyncHandler(async (req, res) => {
  const { foodItemId, rating, comment } = req.body;
  const review = await reviewModel.create({
    userId: req.user.id,
    foodItemId: foodItemId ? Number(foodItemId) : null,
    reviewerName: req.user.full_name,
    rating,
    comment,
  });

  if (foodItemId) {
    await foodModel.recalculateRating(Number(foodItemId));
  }

  res.status(201).json({
    success: true,
    message: 'Thank you for sharing your review!',
    data: review,
  });
});

module.exports = { listReviews, createReview };
