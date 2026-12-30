const { query } = require('../config/db');

async function listByUser(userId) {
  return query(
    `SELECT w.id AS wishlist_id, w.created_at AS saved_at,
            f.*, c.name AS category_name, c.slug AS category_slug
     FROM wishlists w
     INNER JOIN food_items f ON f.id = w.food_item_id
     INNER JOIN categories c ON c.id = f.category_id
     WHERE w.user_id = ?
     ORDER BY w.created_at DESC`,
    [userId]
  );
}

async function listIdsByUser(userId) {
  const rows = await query('SELECT food_item_id FROM wishlists WHERE user_id = ?', [userId]);
  return rows.map((r) => r.food_item_id);
}

async function add(userId, foodItemId) {
  await query(
    'INSERT IGNORE INTO wishlists (user_id, food_item_id) VALUES (?, ?)',
    [userId, foodItemId]
  );
  return listIdsByUser(userId);
}

async function remove(userId, foodItemId) {
  await query('DELETE FROM wishlists WHERE user_id = ? AND food_item_id = ?', [
    userId,
    foodItemId,
  ]);
  return listIdsByUser(userId);
}

module.exports = { listByUser, listIdsByUser, add, remove };
