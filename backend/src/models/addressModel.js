const { query } = require('../config/db');

async function listByUser(userId) {
  return query(
    'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC',
    [userId]
  );
}

async function findByIdForUser(id, userId) {
  const rows = await query(
    'SELECT * FROM addresses WHERE id = ? AND user_id = ? LIMIT 1',
    [id, userId]
  );
  return rows[0] || null;
}

async function create(userId, data) {
  if (data.isDefault) {
    await query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }
  const result = await query(
    `INSERT INTO addresses
     (user_id, label, recipient_name, phone, address_line1, address_line2, landmark, city, state, pincode, is_default)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userId,
      data.label || 'Home',
      data.recipientName,
      data.phone,
      data.addressLine1,
      data.addressLine2 || null,
      data.landmark || null,
      data.city,
      data.state || 'Karnataka',
      data.pincode,
      data.isDefault ? 1 : 0,
    ]
  );
  return findByIdForUser(result.insertId, userId);
}

async function update(id, userId, data) {
  if (data.isDefault) {
    await query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  }
  await query(
    `UPDATE addresses
     SET label = ?, recipient_name = ?, phone = ?, address_line1 = ?, address_line2 = ?,
         landmark = ?, city = ?, state = ?, pincode = ?, is_default = ?
     WHERE id = ? AND user_id = ?`,
    [
      data.label || 'Home',
      data.recipientName,
      data.phone,
      data.addressLine1,
      data.addressLine2 || null,
      data.landmark || null,
      data.city,
      data.state || 'Karnataka',
      data.pincode,
      data.isDefault ? 1 : 0,
      id,
      userId,
    ]
  );
  return findByIdForUser(id, userId);
}

async function remove(id, userId) {
  await query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, userId]);
}

async function setDefault(id, userId) {
  await query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
  await query('UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [id, userId]);
  return findByIdForUser(id, userId);
}

module.exports = { listByUser, findByIdForUser, create, update, remove, setDefault };
