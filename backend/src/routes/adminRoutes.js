const express = require('express');
const { body, param } = require('express-validator');
const adminController = require('../controllers/adminController');
const { authenticateAdmin } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();
router.use(authenticateAdmin);

router.get('/dashboard', adminController.getDashboard);

// Foods
router.get('/foods', adminController.listFoods);
router.post(
  '/foods',
  [
    body('categoryId').isInt({ min: 1 }).withMessage('Category is required.'),
    body('name').trim().isLength({ min: 2, max: 140 }).withMessage('Dish name is required.'),
    body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('Description must be at least 10 characters.'),
    body('price').isFloat({ min: 1, max: 50000 }).withMessage('Enter a valid price in INR.'),
    body('imageUrl').trim().isURL().withMessage('Provide a valid food image URL.'),
    body('spiceLevel').optional().isIn(['Mild', 'Medium', 'Hot', 'Sweet', 'None']),
  ],
  validateRequest,
  adminController.createFood
);
router.put(
  '/foods/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.updateFood
);
router.delete(
  '/foods/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.deleteFood
);

// Categories
router.get('/categories', adminController.listCategories);
router.post(
  '/categories',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Category name is required.'),
    body('imageUrl').trim().isURL().withMessage('Provide a valid image URL.'),
  ],
  validateRequest,
  adminController.createCategory
);
router.put(
  '/categories/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.updateCategory
);
router.delete(
  '/categories/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.deleteCategory
);

// Orders
router.get('/orders', adminController.listOrders);
router.patch(
  '/orders/:id/status',
  [
    param('id').isInt({ min: 1 }),
    body('status').isIn(['Pending', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled']),
  ],
  validateRequest,
  adminController.updateOrderStatus
);

// Coupons
router.get('/coupons', adminController.listCoupons);
router.post(
  '/coupons',
  [
    body('code').trim().matches(/^[A-Za-z0-9_-]{3,40}$/).withMessage('Coupon code must be alphanumeric (3–40 chars).'),
    body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Coupon title is required.'),
    body('discountType').isIn(['percentage', 'flat']),
    body('discountValue').isFloat({ min: 1, max: 10000 }),
    body('minOrderAmount').optional().isFloat({ min: 0 }),
  ],
  validateRequest,
  adminController.createCoupon
);
router.put(
  '/coupons/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.updateCoupon
);
router.delete(
  '/coupons/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.deleteCoupon
);

// Users
router.get('/users', adminController.listUsers);
router.patch(
  '/users/:id/status',
  [param('id').isInt({ min: 1 }), body('isActive').isBoolean()],
  validateRequest,
  adminController.toggleUserStatus
);

// Reviews
router.get('/reviews', adminController.listReviews);
router.patch(
  '/reviews/:id',
  [param('id').isInt({ min: 1 }), body('isApproved').isBoolean(), body('isFeatured').isBoolean()],
  validateRequest,
  adminController.updateReview
);
router.delete(
  '/reviews/:id',
  [param('id').isInt({ min: 1 })],
  validateRequest,
  adminController.deleteReview
);

module.exports = router;
