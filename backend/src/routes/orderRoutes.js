const express = require('express');
const { body, param } = require('express-validator');
const orderController = require('../controllers/orderController');
const { authenticateUser, optionalUser } = require('../middleware/auth');
const { otpLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

// Public/optional-auth tracking endpoint by unique order ID
router.get('/track/:orderNumber', optionalUser, orderController.trackOrder);

router.use(authenticateUser);

// Email OTP endpoints (powered by Resend)
router.post(
  '/otp/send',
  otpLimiter,
  [
    body('email').optional({ checkFalsy: true }).trim().isEmail().withMessage('Enter a valid email address.'),
    body('orderTotal').optional().isFloat({ min: 0 }),
  ],
  validateRequest,
  orderController.sendOrderOtp
);

router.post(
  '/otp/verify',
  otpLimiter,
  [
    body('email').optional({ checkFalsy: true }).trim().isEmail().withMessage('Enter a valid email address.'),
    body('otp').trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit OTP sent to your email.'),
  ],
  validateRequest,
  orderController.verifyOrderOtp
);

router.post(
  '/',
  [
    body('otpVerificationToken')
      .trim()
      .isLength({ min: 20 })
      .withMessage('Please verify your email with OTP before placing your order.'),
    body('customerName').trim().isLength({ min: 2, max: 120 }).withMessage('Customer name is required.'),
    body('customerPhone').trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number.'),
    body('deliveryAddress').trim().isLength({ min: 8, max: 500 }).withMessage('Full delivery address is required.'),
    body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City is required.'),
    body('pincode').trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit pincode.'),
    body('paymentMethod').isIn(['COD', 'UPI', 'ONLINE']).withMessage('Select a valid payment method.'),
    body('specialInstructions').optional({ checkFalsy: true }).trim().isLength({ max: 300 }),
    body('couponCode').optional({ checkFalsy: true }).trim().isLength({ max: 40 }),
    body('upiId').optional({ checkFalsy: true }).trim().isLength({ max: 100 }),
    body('sandboxToken').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
    body('simulateFailure').optional().isBoolean(),
    // Explicitly reject any accidental raw card fields from ever being processed
    body('cardNumber').not().exists().withMessage('Card numbers must never be sent to the server.'),
    body('cvv').not().exists().withMessage('CVV must never be sent to the server.'),
  ],
  validateRequest,
  orderController.createOrder
);

router.get('/', orderController.listMyOrders);
router.get('/:id', orderController.getMyOrder);
router.patch(
  '/:id/cancel',
  [
    param('id').isInt({ min: 1 }),
    body('reason').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  ],
  validateRequest,
  orderController.cancelOrder
);

module.exports = router;
