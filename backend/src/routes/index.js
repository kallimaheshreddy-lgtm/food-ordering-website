const express = require('express');
const { testConnection } = require('../config/db');
const authRoutes = require('./authRoutes');
const categoryRoutes = require('./categoryRoutes');
const foodRoutes = require('./foodRoutes');
const cartRoutes = require('./cartRoutes');
const addressRoutes = require('./addressRoutes');
const couponRoutes = require('./couponRoutes');
const orderRoutes = require('./orderRoutes');
const wishlistRoutes = require('./wishlistRoutes');
const reviewRoutes = require('./reviewRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.get('/health', async (_req, res) => {
  try {
    const engine = await testConnection();
    res.json({
      success: true,
      service: 'FOODIE HUB API',
      database: 'connected',
      engine,
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      success: false,
      service: 'FOODIE HUB API',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/foods', foodRoutes);
router.use('/cart', cartRoutes);
router.use('/addresses', addressRoutes);
router.use('/coupons', couponRoutes);
router.use('/orders', orderRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
