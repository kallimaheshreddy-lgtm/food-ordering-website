const { query } = require('../config/db');

async function getByUser(userId) {
  return query(
    `SELECT ci.id AS cart_item_id, ci.food_item_id, ci.quantity,
            f.name, f.slug, f.price, f.original_price, f.image_url, f.is_veg,
            f.is_available, f.serving_size, c.name AS category_name
     FROM cart_items ci
     INNER JOIN food_items f ON f.id = ci.food_item_id
     INNER JOIN categories c ON c.id = f.category_id
     WHERE ci.user_id = ?
     ORDER BY ci.created_at DESC`,
    [userId]
  );
}

async function upsertItem(userId, foodItemId, quantity) {
  await query(
    `INSERT INTO cart_items (user_id, food_item_id, quantity)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), 25)`,
    [userId, foodItemId, quantity]
  );
  return getByUser(userId);
}

async function setItemQuantity(userId, foodItemId, quantity) {
  if (quantity <= 0) {
    await query('DELETE FROM cart_items WHERE user_id = ? AND food_item_id = ?', [
      userId,
      foodItemId,
    ]);
  } else {
    await query(
      `INSERT INTO cart_items (user_id, food_item_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
      [userId, foodItemId, Math.min(quantity, 25)]
    );
  }
  return getByUser(userId);
}

async function removeItem(userId, foodItemId) {
  await query('DELETE FROM cart_items WHERE user_id = ? AND food_item_id = ?', [
    userId,
    foodItemId,
  ]);
  return getByUser(userId);
}

async function clearCart(userId, connection = null) {
  if (connection) {
    await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [userId]);
  } else {
    await query('DELETE FROM cart_items WHERE user_id = ?', [userId]);
  }
}

module.exports = { getByUser, upsertItem, setItemQuantity, removeItem, clearCart };
