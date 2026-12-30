const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { authenticateUser } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/', reviewController.listReviews);
router.post(
  '/',
  authenticateUser,
  [
    body('foodItemId').optional({ nullable: true, checkFalsy: true }).isInt({ min: 1 }),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5 stars.'),
    body('comment').trim().isLength({ min: 8, max: 1000 }).withMessage('Review must be at least 8 characters.'),
  ],
  validateRequest,
  reviewController.createReview
);

module.exports = router;
