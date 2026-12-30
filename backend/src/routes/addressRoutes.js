const express = require('express');
const { body, param } = require('express-validator');
const addressController = require('../controllers/addressController');
const { authenticateUser } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();
router.use(authenticateUser);

const addressRules = [
  body('label').optional().trim().isLength({ max: 40 }),
  body('recipientName').trim().isLength({ min: 2, max: 120 }).withMessage('Recipient name is required.'),
  body('phone').trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit Indian mobile number.'),
  body('addressLine1').trim().isLength({ min: 5, max: 255 }).withMessage('Delivery address is required.'),
  body('addressLine2').optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body('landmark').optional({ checkFalsy: true }).trim().isLength({ max: 150 }),
  body('city').trim().isLength({ min: 2, max: 100 }).withMessage('City is required.'),
  body('state').optional().trim().isLength({ max: 100 }),
  body('pincode').trim().matches(/^\d{6}$/).withMessage('Enter a valid 6-digit pincode.'),
  body('isDefault').optional().isBoolean(),
];

router.get('/', addressController.listAddresses);
router.post('/', addressRules, validateRequest, addressController.createAddress);
router.put('/:id', [param('id').isInt({ min: 1 }), ...addressRules], validateRequest, addressController.updateAddress);
router.patch('/:id/default', [param('id').isInt({ min: 1 })], validateRequest, addressController.makeDefaultAddress);
router.delete('/:id', [param('id').isInt({ min: 1 })], validateRequest, addressController.deleteAddress);

module.exports = router;
