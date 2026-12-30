const { config } = require('../config/env');
const couponModel = require('../models/couponModel');
const { AppError } = require('../middleware/errorHandler');

function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function computeDeliveryCharge(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= config.pricing.freeDeliveryThreshold ? 0 : config.pricing.deliveryFee;
}

function evaluateCoupon(coupon, subtotal) {
  if (!coupon || !coupon.is_active) {
    throw new AppError('This coupon code is invalid or no longer active.', 400);
  }
  if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
    throw new AppError('This coupon has expired.', 400);
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    throw new AppError('This coupon has reached its maximum usage limit.', 400);
  }
  const minAmount = Number(coupon.min_order_amount) || 0;
  if (subtotal < minAmount) {
    throw new AppError(
      `Add ₹${roundMoney(minAmount - subtotal).toFixed(0)} more to unlock ${coupon.code}.`,
      400
    );
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = (subtotal * Number(coupon.discount_value)) / 100;
    if (coupon.max_discount_amount !== null) {
      discount = Math.min(discount, Number(coupon.max_discount_amount));
    }
  } else {
    discount = Number(coupon.discount_value);
  }

  discount = roundMoney(Math.min(discount, subtotal));
  return discount;
}

async function calculateTotals(items, couponCode = null) {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + Number(item.price) * Number(item.quantity), 0)
  );
  const deliveryCharge = computeDeliveryCharge(subtotal);

  let discountAmount = 0;
  let appliedCoupon = null;

  if (couponCode && String(couponCode).trim()) {
    const coupon = await couponModel.findByCode(couponCode);
    discountAmount = evaluateCoupon(coupon, subtotal);
    appliedCoupon = {
      id: coupon.id,
      code: coupon.code,
      title: coupon.title,
      discount_type: coupon.discount_type,
      discount_value: Number(coupon.discount_value),
      discount_amount: discountAmount,
    };
  }

  const grandTotal = roundMoney(Math.max(subtotal + deliveryCharge - discountAmount, 0));

  return {
    subtotal,
    deliveryCharge,
    freeDeliveryThreshold: config.pricing.freeDeliveryThreshold,
    amountForFreeDelivery: roundMoney(
      Math.max(config.pricing.freeDeliveryThreshold - subtotal, 0)
    ),
    discountAmount,
    grandTotal,
    coupon: appliedCoupon,
  };
}

module.exports = {
  roundMoney,
  computeDeliveryCharge,
  evaluateCoupon,
  calculateTotals,
};
