const { query } = require('../config/db');

async function attachItemsAndPayment(orders) {
  if (!orders.length) return [];
  const ids = orders.map((o) => o.id);
  const placeholders = ids.map(() => '?').join(',');

  const [items, payments] = await Promise.all([
    query(`SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY id ASC`, ids),
    query(
      `SELECT id, order_id, payment_method, gateway_name, transaction_ref, amount, status, upi_handle_masked, paid_at
       FROM payments WHERE order_id IN (${placeholders})`,
      ids
    ),
  ]);

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push(item);
  }
  const paymentByOrder = new Map();
  for (const pay of payments) {
    paymentByOrder.set(pay.order_id, pay);
  }

  return orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) || [],
    payment: paymentByOrder.get(order.id) || null,
  }));
}

async function findById(id) {
  const rows = await query('SELECT * FROM orders WHERE id = ? LIMIT 1', [id]);
  if (!rows.length) return null;
  const [enriched] = await attachItemsAndPayment(rows);
  return enriched;
}

async function findByOrderNumber(orderNumber) {
  const rows = await query('SELECT * FROM orders WHERE order_number = ? LIMIT 1', [orderNumber]);
  if (!rows.length) return null;
  const [enriched] = await attachItemsAndPayment(rows);
  return enriched;
}

async function listByUser(userId) {
  const rows = await query(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [userId]
  );
  return attachItemsAndPayment(rows);
}

async function listAll({ status = '', search = '', limit = 100, offset = 0 } = {}) {
  const conditions = [];
  const params = [];

  if (status && status !== 'All') {
    conditions.push('o.order_status = ?');
    params.push(status);
  }
  if (search) {
    conditions.push('(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ? OR u.email LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 250);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  const rows = await query(
    `SELECT o.*, u.email AS user_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     ${where}
     ORDER BY o.created_at DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    params
  );
  return attachItemsAndPayment(rows);
}

async function updateStatus(id, status, reason = null) {
  if (status === 'Delivered') {
    await query(
      `UPDATE orders
       SET order_status = ?, delivered_at = NOW(),
           payment_status = CASE WHEN payment_method = 'COD' THEN 'Paid' ELSE payment_status END
       WHERE id = ?`,
      [status, id]
    );
    await query(
      `UPDATE payments SET status = 'Success', paid_at = COALESCE(paid_at, NOW())
       WHERE order_id = ? AND payment_method = 'COD'`,
      [id]
    );
  } else if (status === 'Cancelled') {
    await query(
      `UPDATE orders
       SET order_status = 'Cancelled', cancellation_reason = ?, cancelled_at = NOW(),
           payment_status = CASE WHEN payment_status = 'Paid' THEN 'Refunded' ELSE payment_status END
       WHERE id = ?`,
      [reason || 'Cancelled', id]
    );
    await query(
      `UPDATE payments SET status = 'Refunded' WHERE order_id = ? AND status = 'Success'`,
      [id]
    );
  } else {
    await query('UPDATE orders SET order_status = ? WHERE id = ?', [status, id]);
  }
  return findById(id);
}

async function getDashboardStats() {
  const [[summary]] = await Promise.all([
    query(
      `SELECT
         COUNT(*) AS total_orders,
         SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END) AS pending_orders,
         SUM(CASE WHEN order_status IN ('Confirmed', 'Preparing', 'Out for Delivery') THEN 1 ELSE 0 END) AS active_orders,
         SUM(CASE WHEN order_status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_orders,
         SUM(CASE WHEN order_status = 'Cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
         COALESCE(SUM(CASE WHEN order_status != 'Cancelled' THEN grand_total ELSE 0 END), 0) AS total_revenue,
         COALESCE(SUM(CASE WHEN order_status != 'Cancelled' AND DATE(created_at) = CURDATE() THEN grand_total ELSE 0 END), 0) AS today_revenue
       FROM orders`
    ),
  ]);
  const [[counts]] = await Promise.all([
    query(
      `SELECT
         (SELECT COUNT(*) FROM users) AS total_users,
         (SELECT COUNT(*) FROM food_items) AS total_foods,
         (SELECT COUNT(*) FROM categories WHERE is_active = 1) AS total_categories,
         (SELECT COUNT(*) FROM coupons WHERE is_active = 1) AS active_coupons`
    ),
  ]);
  const recentOrders = await listAll({ limit: 8 });
  const topItems = await query(
    `SELECT item_name, SUM(quantity) AS total_qty, SUM(line_total) AS total_sales
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     WHERE o.order_status != 'Cancelled'
     GROUP BY item_name
     ORDER BY total_qty DESC
     LIMIT 6`
  );
  const statusBreakdown = await query(
    `SELECT order_status, COUNT(*) AS count
     FROM orders
     GROUP BY order_status`
  );

  return {
    ...summary,
    ...counts,
    recentOrders,
    topItems,
    statusBreakdown,
  };
}

module.exports = { findById, findByOrderNumber, listByUser, listAll, updateStatus, getDashboardStats };
