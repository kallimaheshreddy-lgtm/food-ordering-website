const express = require('express');
const { param } = require('express-validator');
const wishlistController = require('../controllers/wishlistController');
const { authenticateUser } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();
router.use(authenticateUser);

router.get('/', wishlistController.getWishlist);
router.get('/ids', wishlistController.getWishlistIds);
router.post('/:foodItemId', [param('foodItemId').isInt({ min: 1 })], validateRequest, wishlistController.addToWishlist);
router.delete('/:foodItemId', [param('foodItemId').isInt({ min: 1 })], validateRequest, wishlistController.removeFromWishlist);

module.exports = router;
