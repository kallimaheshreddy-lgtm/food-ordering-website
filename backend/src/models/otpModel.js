const { query } = require('../config/db');

async function invalidatePendingForUser(userId) {
  await query(
    'DELETE FROM order_otps WHERE user_id = ? AND verified_at IS NULL AND used_at IS NULL',
    [userId]
  );
}

async function createOtp({ userId, email, otpHash, expiresAt }) {
  await invalidatePendingForUser(userId);
  const result = await query(
    `INSERT INTO order_otps (user_id, email, otp_hash, expires_at)
     VALUES (?, ?, ?, ?)`,
    [userId, email.toLowerCase().trim(), otpHash, expiresAt]
  );
  return findById(result.insertId);
}

async function findById(id) {
  const rows = await query('SELECT * FROM order_otps WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

async function findLatestActiveForUser(userId, email) {
  const rows = await query(
    `SELECT * FROM order_otps
     WHERE user_id = ? AND email = ? AND used_at IS NULL AND verified_at IS NULL
     ORDER BY id DESC
     LIMIT 1`,
    [userId, email.toLowerCase().trim()]
  );
  return rows[0] || null;
}

async function incrementAttempts(id) {
  await query('UPDATE order_otps SET attempts = attempts + 1 WHERE id = ?', [id]);
}

async function markVerified(id, verificationTokenHash, newExpiresAt) {
  await query(
    `UPDATE order_otps
     SET verified_at = NOW(), verification_token_hash = ?, expires_at = ?
     WHERE id = ?`,
    [verificationTokenHash, newExpiresAt, id]
  );
}

async function findValidVerificationToken(userId, tokenHash) {
  const rows = await query(
    `SELECT * FROM order_otps
     WHERE user_id = ?
       AND verification_token_hash = ?
       AND verified_at IS NOT NULL
       AND used_at IS NULL
       AND expires_at > NOW()
     LIMIT 1`,
    [userId, tokenHash]
  );
  return rows[0] || null;
}

async function markUsed(id, connection = null) {
  if (connection) {
    await connection.execute('UPDATE order_otps SET used_at = NOW() WHERE id = ?', [id]);
  } else {
    await query('UPDATE order_otps SET used_at = NOW() WHERE id = ?', [id]);
  }
}

module.exports = {
  createOtp,
  findLatestActiveForUser,
  incrementAttempts,
  markVerified,
  findValidVerificationToken,
  markUsed,
};
