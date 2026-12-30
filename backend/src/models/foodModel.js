const { query } = require('../config/db');

const SORT_MAP = {
  popular: 'f.is_popular DESC, f.rating_avg DESC, f.rating_count DESC',
  bestseller: 'f.is_bestseller DESC, f.rating_count DESC',
  price_asc: 'f.price ASC',
  price_desc: 'f.price DESC',
  rating: 'f.rating_avg DESC, f.rating_count DESC',
  newest: 'f.created_at DESC',
};

async function list({
  search = '',
  category = '',
  isVeg,
  popular,
  bestseller,
  minPrice,
  maxPrice,
  minRating,
  sort = 'popular',
  includeUnavailable = false,
  limit = 60,
  offset = 0,
} = {}) {
  const conditions = [];
  const params = [];

  if (!includeUnavailable) {
    conditions.push('f.is_available = 1');
    conditions.push('c.is_active = 1');
  }
  if (search) {
    conditions.push('(f.name LIKE ? OR f.description LIKE ? OR c.name LIKE ?)');
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (category && category !== 'all') {
    if (/^\d+$/.test(String(category))) {
      conditions.push('f.category_id = ?');
      params.push(Number(category));
    } else {
      conditions.push('c.slug = ?');
      params.push(String(category));
    }
  }
  if (isVeg === '1' || isVeg === 'true' || isVeg === true) {
    conditions.push('f.is_veg = 1');
  } else if (isVeg === '0' || isVeg === 'false' || isVeg === false) {
    conditions.push('f.is_veg = 0');
  }
  if (popular === '1' || popular === 'true' || popular === true) {
    conditions.push('f.is_popular = 1');
  }
  if (bestseller === '1' || bestseller === 'true' || bestseller === true) {
    conditions.push('f.is_bestseller = 1');
  }
  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    conditions.push('f.price >= ?');
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    conditions.push('f.price <= ?');
    params.push(Number(maxPrice));
  }
  if (minRating !== undefined && minRating !== '' && !Number.isNaN(Number(minRating))) {
    conditions.push('f.rating_avg >= ?');
    params.push(Number(minRating));
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_MAP[sort] || SORT_MAP.popular;
  const safeLimit = Math.min(Math.max(Number(limit) || 60, 1), 200);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  return query(
    `SELECT f.*, c.name AS category_name, c.slug AS category_slug
     FROM food_items f
     INNER JOIN categories c ON c.id = f.category_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    params
  );
}

async function findById(id) {
  const rows = await query(
    `SELECT f.*, c.name AS category_name, c.slug AS category_slug
     FROM food_items f
     INNER JOIN categories c ON c.id = f.category_id
     WHERE f.id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

async function findBySlug(slug) {
  const rows = await query(
    `SELECT f.*, c.name AS category_name, c.slug AS category_slug
     FROM food_items f
     INNER JOIN categories c ON c.id = f.category_id
     WHERE f.slug = ? LIMIT 1`,
    [slug]
  );
  return rows[0] || null;
}

async function findByIds(ids) {
  if (!ids.length) return [];
  const placeholders = ids.map(() => '?').join(',');
  return query(
    `SELECT f.*, c.name AS category_name, c.slug AS category_slug
     FROM food_items f
     INNER JOIN categories c ON c.id = f.category_id
     WHERE f.id IN (${placeholders})`,
    ids
  );
}

async function create(data) {
  const result = await query(
    `INSERT INTO food_items
     (category_id, name, slug, description, price, original_price, image_url,
      is_veg, is_popular, is_bestseller, is_available, prep_time_mins, calories, serving_size, spice_level)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.categoryId,
      data.name,
      data.slug,
      data.description,
      data.price,
      data.originalPrice ?? null,
      data.imageUrl,
      data.isVeg ? 1 : 0,
      data.isPopular ? 1 : 0,
      data.isBestseller ? 1 : 0,
      data.isAvailable === undefined ? 1 : data.isAvailable ? 1 : 0,
      data.prepTimeMins ?? 20,
      data.calories ?? null,
      data.servingSize || '1 Serving',
      data.spiceLevel || 'Medium',
    ]
  );
  return findById(result.insertId);
}

async function update(id, data) {
  await query(
    `UPDATE food_items
     SET category_id = ?, name = ?, slug = ?, description = ?, price = ?, original_price = ?,
         image_url = ?, is_veg = ?, is_popular = ?, is_bestseller = ?, is_available = ?,
         prep_time_mins = ?, calories = ?, serving_size = ?, spice_level = ?
     WHERE id = ?`,
    [
      data.categoryId,
      data.name,
      data.slug,
      data.description,
      data.price,
      data.originalPrice ?? null,
      data.imageUrl,
      data.isVeg ? 1 : 0,
      data.isPopular ? 1 : 0,
      data.isBestseller ? 1 : 0,
      data.isAvailable ? 1 : 0,
      data.prepTimeMins ?? 20,
      data.calories ?? null,
      data.servingSize || '1 Serving',
      data.spiceLevel || 'Medium',
      id,
    ]
  );
  return findById(id);
}

async function remove(id) {
  await query('DELETE FROM food_items WHERE id = ?', [id]);
}

async function recalculateRating(foodItemId) {
  const rows = await query(
    `SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 4.5) AS avg_rating
     FROM reviews
     WHERE food_item_id = ? AND is_approved = 1`,
    [foodItemId]
  );
  const { cnt, avg_rating: avgRating } = rows[0];
  if (cnt > 0) {
    await query('UPDATE food_items SET rating_avg = ?, rating_count = ? WHERE id = ?', [
      Number(avgRating).toFixed(2),
      cnt,
      foodItemId,
    ]);
  }
}

module.exports = { list, findById, findBySlug, findByIds, create, update, remove, recalculateRating };
