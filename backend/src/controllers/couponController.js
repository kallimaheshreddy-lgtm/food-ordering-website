const { asyncHandler } = require('../middleware/errorHandler');
const couponModel = require('../models/couponModel');
const { evaluateCoupon, computeDeliveryCharge, roundMoney } = require('../services/pricingService');
const { config } = require('../config/env');

const listActiveCoupons = asyncHandler(async (_req, res) => {
  const coupons = await couponModel.listActive();
  res.json({ success: true, data: coupons });
});

const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const numericSubtotal = roundMoney(Number(subtotal) || 0);
  const coupon = await couponModel.findByCode(code);
  const discountAmount = evaluateCoupon(coupon, numericSubtotal);
  const deliveryCharge = computeDeliveryCharge(numericSubtotal);
  const grandTotal = roundMoney(Math.max(numericSubtotal + deliveryCharge - discountAmount, 0));

  res.json({
    success: true,
    message: `Coupon ${coupon.code} applied! You save ₹${discountAmount.toFixed(0)}.`,
    data: {
      coupon: {
        id: coupon.id,
        code: coupon.code,
        title: coupon.title,
        discount_type: coupon.discount_type,
        discount_value: Number(coupon.discount_value),
      },
      subtotal: numericSubtotal,
      deliveryCharge,
      freeDeliveryThreshold: config.pricing.freeDeliveryThreshold,
      discountAmount,
      grandTotal,
    },
  });
});

module.exports = { listActiveCoupons, validateCoupon };
