const { AppError, asyncHandler } = require('../middleware/errorHandler');
const orderModel = require('../models/orderModel');
const orderService = require('../services/orderService');
const otpService = require('../services/otpService');

const sendOrderOtp = asyncHandler(async (req, res) => {
  const result = await otpService.sendOrderVerificationOtp({
    user: req.user,
    email: req.body.email,
    orderTotal: req.body.orderTotal,
  });
  res.json({
    success: true,
    message: `A 6-digit OTP has been sent to ${result.email}. Valid for ${result.expiresMinutes} minutes.`,
    data: result,
  });
});

const verifyOrderOtp = asyncHandler(async (req, res) => {
  const result = await otpService.verifyOrderOtp({
    user: req.user,
    email: req.body.email,
    otp: req.body.otp,
  });
  res.json({
    success: true,
    message: 'Email verified successfully! You can now place your order.',
    data: result,
  });
});

const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user, req.body);
  res.status(201).json({
    success: true,
    message: `Order ${order.order_number} placed successfully!`,
    data: order,
  });
});

const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await orderModel.listByUser(req.user.id);
  res.json({ success: true, data: orders });
});

const getMyOrder = asyncHandler(async (req, res) => {
  const identifier = req.params.id;
  const order = /^\d+$/.test(identifier)
    ? await orderModel.findById(Number(identifier))
    : await orderModel.findByOrderNumber(identifier);

  if (!order || order.user_id !== req.user.id) {
    throw new AppError('Order not found.', 404);
  }
  res.json({ success: true, data: order });
});

const trackOrder = asyncHandler(async (req, res) => {
  const orderNumber = String(req.params.orderNumber || '').toUpperCase().trim();
  const order = await orderModel.findByOrderNumber(orderNumber);
  if (!order) {
    throw new AppError('No order found with that Order ID. Please check and try again.', 404);
  }

  // Only reveal full private details to the order owner; others get safe tracking summary
  const isOwner = req.user && req.user.id === order.user_id;
  res.json({
    success: true,
    data: isOwner
      ? order
      : {
          order_number: order.order_number,
          order_status: order.order_status,
          payment_method: order.payment_method,
          payment_status: order.payment_status,
          city: order.city,
          item_count: order.items.reduce((sum, item) => sum + item.quantity, 0),
          grand_total: order.grand_total,
          estimated_delivery_at: order.estimated_delivery_at,
          delivered_at: order.delivered_at,
          created_at: order.created_at,
          items: order.items.map((i) => ({ item_name: i.item_name, quantity: i.quantity })),
        },
  });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const updated = await orderService.cancelUserOrder(req.user, id, req.body.reason);
  res.json({
    success: true,
    message: `Order ${updated.order_number} has been cancelled.`,
    data: updated,
  });
});

module.exports = {
  sendOrderOtp,
  verifyOrderOtp,
  createOrder,
  listMyOrders,
  getMyOrder,
  trackOrder,
  cancelOrder,
};
