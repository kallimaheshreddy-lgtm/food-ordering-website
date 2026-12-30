const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticateUser, authenticateAdmin } = require('../middleware/auth');
const { authLimiter, resetLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be 2–120 characters.'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('phone')
      .optional({ checkFalsy: true })
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Please enter a valid 10-digit Indian mobile number.'),
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters long.')
      .matches(/[A-Za-z]/)
      .withMessage('Password must include at least one letter.')
      .matches(/\d/)
      .withMessage('Password must include at least one number.'),
  ],
  validateRequest,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  authController.login
);

router.post(
  '/admin/login',
  authLimiter,
  [
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid admin email.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  authController.adminLogin
);

router.post(
  '/forgot-password',
  resetLimiter,
  [body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address.')],
  validateRequest,
  authController.forgotPassword
);

router.post(
  '/reset-password',
  resetLimiter,
  [
    body('token').trim().isLength({ min: 20 }).withMessage('Invalid reset token.'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters long.')
      .matches(/\d/)
      .withMessage('New password must contain at least one number.'),
  ],
  validateRequest,
  authController.resetPassword
);

router.get('/me', authenticateUser, authController.me);
router.get('/admin/me', authenticateAdmin, authController.adminMe);

router.put(
  '/profile',
  authenticateUser,
  [
    body('fullName').trim().isLength({ min: 2, max: 120 }).withMessage('Full name must be 2–120 characters.'),
    body('phone')
      .optional({ checkFalsy: true })
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Please enter a valid 10-digit mobile number.'),
    body('avatarUrl').optional({ checkFalsy: true }).trim().isURL().withMessage('Avatar must be a valid URL.'),
  ],
  validateRequest,
  authController.updateProfile
);

router.put(
  '/change-password',
  authenticateUser,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters long.')
      .matches(/\d/)
      .withMessage('New password must include at least one number.'),
  ],
  validateRequest,
  authController.changePassword
);

module.exports = router;
