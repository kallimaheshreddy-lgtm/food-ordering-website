const { query } = require('../config/db');

async function listPublic() {
  return query(
    `SELECT c.id, c.name, c.slug, c.description, c.image_url, c.display_order,
            COUNT(f.id) AS item_count,
            MIN(CASE WHEN f.is_available = 1 THEN f.price END) AS starting_price
     FROM categories c
     LEFT JOIN food_items f ON f.category_id = c.id AND f.is_available = 1
     WHERE c.is_active = 1
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC`
  );
}

async function listAll() {
  return query(
    `SELECT c.*, COUNT(f.id) AS item_count
     FROM categories c
     LEFT JOIN food_items f ON f.category_id = c.id
     GROUP BY c.id
     ORDER BY c.display_order ASC, c.name ASC`
  );
}

async function findById(id) {
  const rows = await query('SELECT * FROM categories WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function create({ name, slug, description, imageUrl, displayOrder = 0, isActive = 1 }) {
  const result = await query(
    `INSERT INTO categories (name, slug, description, image_url, display_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [name, slug, description || null, imageUrl, Number(displayOrder) || 0, isActive ? 1 : 0]
  );
  return findById(result.insertId);
}

async function update(id, { name, slug, description, imageUrl, displayOrder, isActive }) {
  await query(
    `UPDATE categories
     SET name = ?, slug = ?, description = ?, image_url = ?, display_order = ?, is_active = ?
     WHERE id = ?`,
    [name, slug, description || null, imageUrl, Number(displayOrder) || 0, isActive ? 1 : 0, id]
  );
  return findById(id);
}

async function remove(id) {
  await query('DELETE FROM categories WHERE id = ?', [id]);
}

module.exports = { listPublic, listAll, findById, create, update, remove };
