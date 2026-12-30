const { query } = require('../config/db');

async function findByEmail(email) {
  const rows = await query(
    'SELECT id, full_name, email, password_hash, role, is_active, last_login_at, created_at FROM admins WHERE email = ? LIMIT 1',
    [email.toLowerCase()]
  );
  return rows[0] || null;
}

async function findByIdSafe(id) {
  const rows = await query(
    'SELECT id, full_name, email, role, is_active, last_login_at, created_at FROM admins WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function updateLastLogin(id) {
  await query('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [id]);
}

module.exports = { findByEmail, findByIdSafe, updateLastLogin };
