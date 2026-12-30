const { query } = require('../config/db');

async function findByEmail(email) {
  const rows = await query(
    'SELECT id, clerk_user_id, full_name, email, phone, password_hash, avatar_url, is_active, last_login_at, created_at FROM users WHERE email = ? LIMIT 1',
    [email.toLowerCase()]
  );
  return rows[0] || null;
}

async function findByClerkId(clerkUserId) {
  const rows = await query(
    'SELECT id, clerk_user_id, full_name, email, phone, avatar_url, is_active, last_login_at, created_at, updated_at FROM users WHERE clerk_user_id = ? LIMIT 1',
    [clerkUserId]
  );
  return rows[0] || null;
}

async function findByIdSafe(id) {
  const rows = await query(
    'SELECT id, clerk_user_id, full_name, email, phone, avatar_url, is_active, last_login_at, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function linkClerkUserId(id, clerkUserId, avatarUrl = null) {
  await query(
    'UPDATE users SET clerk_user_id = ?, avatar_url = COALESCE(?, avatar_url), last_login_at = NOW() WHERE id = ?',
    [clerkUserId, avatarUrl, id]
  );
  return findByIdSafe(id);
}

async function createFromClerk({ clerkUserId, fullName, email, phone = null, avatarUrl = null }) {
  const crypto = require('crypto');
  // Non-usable placeholder hash for Clerk-managed accounts (password auth lives in Clerk)
  const sentinelHash = `!clerk:${crypto.randomBytes(24).toString('hex')}`;
  const result = await query(
    'INSERT INTO users (clerk_user_id, full_name, email, phone, password_hash, avatar_url, is_active, last_login_at) VALUES (?, ?, ?, ?, ?, ?, 1, NOW())',
    [clerkUserId, fullName, email.toLowerCase(), phone || null, sentinelHash, avatarUrl || null]
  );
  return findByIdSafe(result.insertId);
}

async function findByIdWithPassword(id) {
  const rows = await query(
    'SELECT id, full_name, email, phone, password_hash, is_active FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function create({ fullName, email, phone, passwordHash }) {
  const result = await query(
    'INSERT INTO users (full_name, email, phone, password_hash, is_active) VALUES (?, ?, ?, ?, 1)',
    [fullName, email.toLowerCase(), phone || null, passwordHash]
  );
  return findByIdSafe(result.insertId);
}

async function updateProfile(id, { fullName, phone, avatarUrl }) {
  await query(
    'UPDATE users SET full_name = ?, phone = ?, avatar_url = ? WHERE id = ?',
    [fullName, phone || null, avatarUrl || null, id]
  );
  return findByIdSafe(id);
}

async function updatePassword(id, passwordHash) {
  await query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
}

async function updateLastLogin(id) {
  await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
}

async function listAll({ search = '', limit = 100, offset = 0 } = {}) {
  const params = [];
  let where = '';
  if (search) {
    where = 'WHERE u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 200);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  return query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at,
            COUNT(o.id) AS total_orders,
            COALESCE(SUM(CASE WHEN o.order_status != 'Cancelled' THEN o.grand_total ELSE 0 END), 0) AS total_spent
     FROM users u
     LEFT JOIN orders o ON o.user_id = u.id
     ${where}
     GROUP BY u.id
     ORDER BY u.created_at DESC
     LIMIT ${safeLimit} OFFSET ${safeOffset}`,
    params
  );
}

async function setActiveStatus(id, isActive) {
  await query('UPDATE users SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, id]);
  return findByIdSafe(id);
}

async function storeResetToken(userId, tokenHash, expiresAt) {
  await query('DELETE FROM password_reset_tokens WHERE user_id = ? AND used_at IS NULL', [userId]);
  await query(
    'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
    [userId, tokenHash, expiresAt]
  );
}

async function findValidResetToken(tokenHash) {
  const rows = await query(
    `SELECT id, user_id, expires_at
     FROM password_reset_tokens
     WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
     LIMIT 1`,
    [tokenHash]
  );
  return rows[0] || null;
}

async function markResetTokenUsed(id) {
  await query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?', [id]);
}

module.exports = {
  findByEmail,
  findByClerkId,
  findByIdSafe,
  findByIdWithPassword,
  linkClerkUserId,
  createFromClerk,
  create,
  updateProfile,
  updatePassword,
  updateLastLogin,
  listAll,
  setActiveStatus,
  storeResetToken,
  findValidResetToken,
  markResetTokenUsed,
};
