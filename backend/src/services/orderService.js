const crypto = require('crypto');
const { withTransaction } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const cartModel = require('../models/cartModel');
const couponModel = require('../models/couponModel');
const orderModel = require('../models/orderModel');
const otpModel = require('../models/otpModel');
const { calculateTotals } = require('./pricingService');
const { processSandboxPayment } = require('./paymentService');
const { assertValidVerificationToken } = require('./otpService');
const { sendOrderConfirmationEmail } = require('./emailService');

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const CANCELLABLE_STATUSES = new Set(['Pending', 'Confirmed']);

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `FH-${datePart}-${randomPart}`;
}

async function placeOrder(user, payload) {
  // Enforce verified Email OTP before placing any order
  const otpRecord = await assertValidVerificationToken(user.id, payload.otpVerificationToken);

  // Always load authoritative items & prices from MySQL (never trust client-submitted prices!)
  let lineItems = [];

  if (Array.isArray(payload.items) && payload.items.length > 0) {
    // Support syncing if guest checkout just logged in, verifying against DB prices
    const ids = [...new Set(payload.items.map((i) => Number(i.foodItemId)).filter((n) => n > 0))];
    if (!ids.length) {
      throw new AppError('Your cart is empty.', 400);
    }
    const placeholders = ids.map(() => '?').join(',');
    const dbRows = await require('../config/db').query(
      `SELECT id AS food_item_id, name, price, image_url, is_veg, is_available
       FROM food_items WHERE id IN (${placeholders})`,
      ids
    );
    const byId = new Map(dbRows.map((row) => [row.food_item_id, row]));
    for (const item of payload.items) {
      const food = byId.get(Number(item.foodItemId));
      const qty = Math.min(Math.max(Number(item.quantity) || 0, 0), 25);
      if (!food || qty <= 0) continue;
      if (!food.is_available) {
        throw new AppError(`"${food.name}" is currently unavailable. Please remove it from your cart.`, 400);
      }
      lineItems.push({ ...food, quantity: qty });
    }
  } else {
    const cartRows = await cartModel.getByUser(user.id);
    for (const row of cartRows) {
      if (!row.is_available) {
        throw new AppError(`"${row.name}" is currently unavailable. Please remove it from your cart.`, 400);
      }
      lineItems.push(row);
    }
  }

  if (!lineItems.length) {
    throw new AppError('Your cart is empty. Add delicious dishes before checking out.', 400);
  }

  const pricing = await calculateTotals(lineItems, payload.couponCode || null);

  // Process payment in sandbox/test mode BEFORE opening final order commit
  const paymentResult = processSandboxPayment({
    method: payload.paymentMethod,
    amount: pricing.grandTotal,
    upiId: payload.upiId,
    sandboxToken: payload.sandboxToken,
    simulateFailure: Boolean(payload.simulateFailure),
  });

  const orderNumber = generateOrderNumber();
  const initialOrderStatus = paymentResult.paymentStatus === 'Paid' ? 'Confirmed' : 'Pending';
  const estimatedDeliveryAt = new Date(Date.now() + 35 * 60 * 1000);

  const createdOrderId = await withTransaction(async (connection) => {
    const [orderRes] = await connection.execute(
      `INSERT INTO orders
       (order_number, user_id, address_id, coupon_id, coupon_code,
        customer_name, customer_phone, delivery_address, city, pincode, special_instructions,
        subtotal, delivery_charge, discount_amount, grand_total,
        payment_method, payment_status, order_status, estimated_delivery_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        user.id,
        payload.addressId || null,
        pricing.coupon ? pricing.coupon.id : null,
        pricing.coupon ? pricing.coupon.code : null,
        payload.customerName,
        payload.customerPhone,
        payload.deliveryAddress,
        payload.city,
        payload.pincode,
        payload.specialInstructions || null,
        pricing.subtotal,
        pricing.deliveryCharge,
        pricing.discountAmount,
        pricing.grandTotal,
        payload.paymentMethod,
        paymentResult.paymentStatus,
        initialOrderStatus,
        estimatedDeliveryAt,
      ]
    );

    const orderId = orderRes.insertId;

    for (const item of lineItems) {
      const unitPrice = Number(item.price);
      const qty = Number(item.quantity);
      const lineTotal = Math.round((unitPrice * qty + Number.EPSILON) * 100) / 100;
      await connection.execute(
        `INSERT INTO order_items
         (order_id, food_item_id, item_name, item_image, is_veg, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, item.food_item_id, item.name, item.image_url, item.is_veg ? 1 : 0, unitPrice, qty, lineTotal]
      );
    }

    await connection.execute(
      `INSERT INTO payments
       (order_id, user_id, payment_method, gateway_name, transaction_ref, amount, currency,
        status, upi_handle_masked, payment_notes, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, 'INR', ?, ?, ?, ?)`,
      [
        orderId,
        user.id,
        payload.paymentMethod,
        paymentResult.gatewayName,
        paymentResult.transactionRef,
        pricing.grandTotal,
        paymentResult.recordStatus,
        paymentResult.upiHandleMasked,
        paymentResult.notes,
        paymentResult.paidAt,
      ]
    );

    if (pricing.coupon) {
      await couponModel.incrementUsage(pricing.coupon.id, connection);
    }

    await otpModel.markUsed(otpRecord.id, connection);
    await cartModel.clearCart(user.id, connection);
    return orderId;
  });

  const createdOrder = await orderModel.findById(createdOrderId);

  // Send Order Confirmation email via Resend (non-blocking)
  sendOrderConfirmationEmail({
    to: otpRecord.email || user.email,
    order: createdOrder,
  }).catch(() => {});

  return createdOrder;
}

async function cancelUserOrder(user, orderId, reason) {
  const order = await orderModel.findById(orderId);
  if (!order || order.user_id !== user.id) {
    throw new AppError('Order not found.', 404);
  }
  if (!CANCELLABLE_STATUSES.has(order.order_status)) {
    throw new AppError(
      `Orders in "${order.order_status}" stage cannot be cancelled as our kitchen has already started preparing it.`,
      400
    );
  }
  return orderModel.updateStatus(order.id, 'Cancelled', reason || 'Cancelled by customer');
}

module.exports = {
  ORDER_STATUSES,
  CANCELLABLE_STATUSES,
  generateOrderNumber,
  placeOrder,
  cancelUserOrder,
};
