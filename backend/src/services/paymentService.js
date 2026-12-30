const crypto = require('crypto');
const { AppError } = require('../middleware/errorHandler');

function maskUpiHandle(upiId) {
  if (!upiId || typeof upiId !== 'string') return null;
  const parts = upiId.trim().split('@');
  if (parts.length !== 2) return null;
  const [name, bank] = parts;
  const visible = name.length <= 2 ? name[0] : name.slice(0, 2);
  return `${visible}***@${bank}`;
}

/**
 * Sandbox / Test-mode payment processor.
 * IMPORTANT SECURITY RULE: Never accept, log, or store raw card numbers, CVV, or expiry!
 * Online payments only accept a client-generated sandbox confirmation token.
 */
function processSandboxPayment({ method, amount, upiId, sandboxToken, simulateFailure = false }) {
  const randomSuffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase();

  if (method === 'COD') {
    return {
      gatewayName: 'Cash on Delivery',
      transactionRef: `FP-COD-${timestamp}-${randomSuffix}`,
      paymentStatus: 'Pending',
      recordStatus: 'Pending',
      upiHandleMasked: null,
      notes: 'Collect cash or UPI upon delivery.',
      paidAt: null,
    };
  }

  if (method === 'UPI') {
    const cleanUpi = String(upiId || '').trim();
    if (!/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/.test(cleanUpi)) {
      throw new AppError('Please enter a valid UPI ID (example: name@okaxis).', 400);
    }
    if (simulateFailure) {
      throw new AppError('Sandbox UPI payment declined. Please retry or choose another method.', 402);
    }
    return {
      gatewayName: 'FoodiePay UPI Sandbox',
      transactionRef: `FP-UPI-${timestamp}-${randomSuffix}`,
      paymentStatus: 'Paid',
      recordStatus: 'Success',
      upiHandleMasked: maskUpiHandle(cleanUpi),
      notes: `UPI test-mode payment verified for ₹${Number(amount).toFixed(2)}.`,
      paidAt: new Date(),
    };
  }

  if (method === 'ONLINE') {
    if (!sandboxToken || String(sandboxToken).length < 8) {
      throw new AppError('Online payment verification token is missing. Please complete the payment popup.', 400);
    }
    if (simulateFailure) {
      throw new AppError('Sandbox gateway declined this test transaction. No amount was charged.', 402);
    }
    return {
      gatewayName: 'FoodiePay Gateway Sandbox',
      transactionRef: `FP-ONL-${timestamp}-${randomSuffix}`,
      paymentStatus: 'Paid',
      recordStatus: 'Success',
      upiHandleMasked: null,
      notes: `Online sandbox authorization confirmed (${String(sandboxToken).slice(0, 18)}). Zero card details stored.`,
      paidAt: new Date(),
    };
  }

  throw new AppError('Unsupported payment method.', 400);
}

module.exports = { processSandboxPayment, maskUpiHandle };
