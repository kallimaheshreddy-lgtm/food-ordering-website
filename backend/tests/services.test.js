const test = require('node:test');
const assert = require('node:assert/strict');

const { roundMoney, computeDeliveryCharge, evaluateCoupon } = require('../src/services/pricingService');
const { processSandboxPayment, maskUpiHandle } = require('../src/services/paymentService');
const { hashPassword, verifyPassword, signAccessToken, generateResetToken, hashResetToken, slugify } = require('../src/services/authService');
const { generateOrderNumber } = require('../src/services/orderService');
const { stripUnsafeText } = require('../src/middleware/sanitize');
const app = require('../src/app');
const jwt = require('jsonwebtoken');
const { config } = require('../src/config/env');

test('pricingService calculates delivery charges and rounds correctly', () => {
  assert.equal(roundMoney(19.995), 20);
  assert.equal(computeDeliveryCharge(0), 0);
  assert.equal(computeDeliveryCharge(350), config.pricing.deliveryFee);
  assert.equal(computeDeliveryCharge(499), 0);
  assert.equal(computeDeliveryCharge(1200), 0);
});

test('pricingService evaluates percentage and flat coupons accurately', () => {
  const pctCoupon = {
    code: 'WELCOME50',
    is_active: 1,
    discount_type: 'percentage',
    discount_value: 50,
    min_order_amount: 299,
    max_discount_amount: 150,
    usage_limit: 100,
    used_count: 5,
    expires_at: '2099-12-31T23:59:59Z',
  };
  assert.equal(evaluateCoupon(pctCoupon, 400), 150);
  assert.equal(evaluateCoupon(pctCoupon, 300), 150);
  assert.throws(() => evaluateCoupon(pctCoupon, 200), /Add ₹99 more/);

  const flatCoupon = {
    code: 'FOODIE100',
    is_active: 1,
    discount_type: 'flat',
    discount_value: 100,
    min_order_amount: 500,
    max_discount_amount: 100,
    usage_limit: null,
    used_count: 0,
    expires_at: null,
  };
  assert.equal(evaluateCoupon(flatCoupon, 550), 100);
});

test('paymentService masks UPI handles and processes sandbox modes safely', () => {
  assert.equal(maskUpiHandle('aarav@okaxis'), 'aa***@okaxis');

  const cod = processSandboxPayment({ method: 'COD', amount: 350 });
  assert.equal(cod.paymentStatus, 'Pending');
  assert.match(cod.transactionRef, /^FP-COD-/);

  const upi = processSandboxPayment({ method: 'UPI', amount: 500, upiId: 'priya@ybl' });
  assert.equal(upi.paymentStatus, 'Paid');
  assert.equal(upi.upiHandleMasked, 'pr***@ybl');

  assert.throws(() => processSandboxPayment({ method: 'UPI', amount: 500, upiId: 'invalid' }));

  const online = processSandboxPayment({
    method: 'ONLINE',
    amount: 799,
    sandboxToken: 'SBX-TEST-123456',
  });
  assert.equal(online.paymentStatus, 'Paid');
  assert.match(online.transactionRef, /^FP-ONL-/);
});

test('authService hashes passwords, verifies JWTs, and hashes reset tokens', async () => {
  const hash = await hashPassword('StrongPass123');
  assert.notEqual(hash, 'StrongPass123');
  assert.equal(await verifyPassword('StrongPass123', hash), true);
  assert.equal(await verifyPassword('WrongPass', hash), false);

  const token = signAccessToken({ id: 42, email: 'user@foodiehub.in', type: 'user', role: 'customer' });
  const decoded = jwt.verify(token, config.jwt.secret);
  assert.equal(decoded.sub, 42);
  assert.equal(decoded.type, 'user');

  const reset = generateResetToken();
  assert.equal(hashResetToken(reset.rawToken), reset.tokenHash);
  assert.equal(slugify('Hyderabadi Chicken Dum Biryani!'), 'hyderabadi-chicken-dum-biryani');
});

test('orderService generates unique formatted order numbers', () => {
  const id1 = generateOrderNumber();
  const id2 = generateOrderNumber();
  assert.match(id1, /^FH-\d{8}-[A-F0-9]{6}$/);
  assert.notEqual(id1, id2);
});

test('sanitize strips script tags and unsafe event handlers', () => {
  assert.equal(stripUnsafeText('<script>alert(1)</script>Hello'), 'Hello');
  assert.equal(stripUnsafeText('javascript:alert(1)'), 'alert(1)');
});

test('Express app initializes and rejects unauthenticated protected routes', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const rootRes = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(rootRes.status, 200);
    const rootJson = await rootRes.json();
    assert.equal(rootJson.name, 'FOODIE HUB REST API');

    const cartRes = await fetch(`http://127.0.0.1:${port}/api/cart`);
    assert.equal(cartRes.status, 401);

    const adminRes = await fetch(`http://127.0.0.1:${port}/api/admin/dashboard`);
    assert.equal(adminRes.status, 401);

    const missingRes = await fetch(`http://127.0.0.1:${port}/api/does-not-exist`);
    assert.equal(missingRes.status, 404);
  } finally {
    server.close();
  }
});
