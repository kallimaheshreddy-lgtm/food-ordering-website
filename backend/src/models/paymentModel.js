const { query } = require('../config/db');

async function findByOrderId(orderId) {
  const rows = await query(
    `SELECT id, order_id, user_id, payment_method, gateway_name, transaction_ref,
            amount, currency, status, upi_handle_masked, payment_notes, paid_at, created_at
     FROM payments WHERE order_id = ? LIMIT 1`,
    [orderId]
  );
  return rows[0] || null;
}

module.exports = { findByOrderId };
