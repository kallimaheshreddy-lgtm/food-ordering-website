const { query } = require('../config/db');

async function listPublic({ foodItemId = null, featured = false, limit = 12 } = {}) {
  const conditions = ['r.is_approved = 1'];
  const params = [];

  if (foodItemId) {
    conditions.push('r.food_item_id = ?');
    params.push(Number(foodItemId));
  }
  if (featured) {
    conditions.push('r.is_featured = 1');
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 100);

  return query(
    `SELECT r.id, r.food_item_id, r.reviewer_name, r.rating, r.comment, r.is_featured, r.created_at,
            f.name AS food_name, f.image_url AS food_image
     FROM reviews r
     LEFT JOIN food_items f ON f.id = r.food_item_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY r.is_featured DESC, r.created_at DESC
     LIMIT ${safeLimit}`,
    params
  );
}

async function listAll() {
  return query(
    `SELECT r.*, f.name AS food_name
     FROM reviews r
     LEFT JOIN food_items f ON f.id = r.food_item_id
     ORDER BY r.created_at DESC`
  );
}

async function create({ userId, foodItemId, reviewerName, rating, comment }) {
  const result = await query(
    `INSERT INTO reviews (user_id, food_item_id, reviewer_name, rating, comment, is_featured, is_approved)
     VALUES (?, ?, ?, ?, ?, 0, 1)`,
    [userId || null, foodItemId || null, reviewerName, Number(rating), comment]
  );
  const rows = await query('SELECT * FROM reviews WHERE id = ? LIMIT 1', [result.insertId]);
  return rows[0] || null;
}

async function updateModeration(id, { isApproved, isFeatured }) {
  await query('UPDATE reviews SET is_approved = ?, is_featured = ? WHERE id = ?', [
    isApproved ? 1 : 0,
    isFeatured ? 1 : 0,
    id,
  ]);
  const rows = await query('SELECT * FROM reviews WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function remove(id) {
  await query('DELETE FROM reviews WHERE id = ?', [id]);
}

module.exports = { listPublic, listAll, create, updateModeration, remove };
