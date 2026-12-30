const express = require('express');
const { body, param } = require('express-validator');
const cartController = require('../controllers/cartController');
const { authenticateUser } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();
router.use(authenticateUser);

router.get('/', cartController.getCart);

router.post(
  '/items',
  [
    body('foodItemId').isInt({ min: 1 }).withMessage('Valid dish ID is required.'),
    body('quantity').optional().isInt({ min: 1, max: 25 }).withMessage('Quantity must be between 1 and 25.'),
  ],
  validateRequest,
  cartController.addToCart
);

router.put(
  '/items/:foodItemId',
  [
    param('foodItemId').isInt({ min: 1 }),
    body('quantity').isInt({ min: 0, max: 25 }).withMessage('Quantity must be between 0 and 25.'),
  ],
  validateRequest,
  cartController.updateCartItem
);

router.delete(
  '/items/:foodItemId',
  [param('foodItemId').isInt({ min: 1 })],
  validateRequest,
  cartController.removeCartItem
);

router.post('/sync', cartController.syncCart);
router.delete('/', cartController.clearCart);

module.exports = router;
