const express = require('express');
const { body } = require('express-validator');
const couponController = require('../controllers/couponController');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/', couponController.listActiveCoupons);
router.post(
  '/validate',
  [
    body('code').trim().isLength({ min: 2, max: 40 }).withMessage('Enter a valid coupon code.'),
    body('subtotal').isFloat({ min: 0 }).withMessage('Valid order subtotal is required.'),
  ],
  validateRequest,
  couponController.validateCoupon
);

module.exports = router;
