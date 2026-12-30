const { query } = require('../config/db');

async function listActive() {
  return query(
    `SELECT id, code, title, description, discount_type, discount_value,
            min_order_amount, max_discount_amount, expires_at
     FROM coupons
     WHERE is_active = 1
       AND (expires_at IS NULL OR expires_at > NOW())
       AND (usage_limit IS NULL OR used_count < usage_limit)
     ORDER BY min_order_amount ASC`
  );
}

async function listAll() {
  return query('SELECT * FROM coupons ORDER BY created_at DESC');
}

async function findByCode(code) {
  const rows = await query('SELECT * FROM coupons WHERE code = ? LIMIT 1', [
    String(code).toUpperCase().trim(),
  ]);
  return rows[0] || null;
}

async function findById(id) {
  const rows = await query('SELECT * FROM coupons WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function create(data) {
  const result = await query(
    `INSERT INTO coupons
     (code, title, description, discount_type, discount_value, min_order_amount,
      max_discount_amount, usage_limit, expires_at, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.code.toUpperCase().trim(),
      data.title,
      data.description || null,
      data.discountType,
      data.discountValue,
      data.minOrderAmount || 0,
      data.maxDiscountAmount ?? null,
      data.usageLimit ?? null,
      data.expiresAt || null,
      data.isActive === undefined ? 1 : data.isActive ? 1 : 0,
    ]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  await query(
    `UPDATE coupons
     SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?,
         min_order_amount = ?, max_discount_amount = ?, usage_limit = ?, expires_at = ?, is_active = ?
     WHERE id = ?`,
    [
      data.code.toUpperCase().trim(),
      data.title,
      data.description || null,
      data.discountType,
      data.discountValue,
      data.minOrderAmount || 0,
      data.maxDiscountAmount ?? null,
      data.usageLimit ?? null,
      data.expiresAt || null,
      data.isActive ? 1 : 0,
      id,
    ]
  );
  return findById(id);
}

async function remove(id) {
  await query('DELETE FROM coupons WHERE id = ?', [id]);
}

async function incrementUsage(id, connection = null) {
  if (connection) {
    await connection.execute('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [id]);
  } else {
    await query('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?', [id]);
  }
}

module.exports = { listActive, listAll, findByCode, findById, create, update, remove, incrementUsage };
