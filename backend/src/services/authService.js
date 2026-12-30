const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { config } = require('../config/env');

const SALT_ROUNDS = 12;

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
}

async function verifyPassword(plainPassword, passwordHash) {
  return bcrypt.compare(plainPassword, passwordHash);
}

function signAccessToken({ id, email, type = 'user', role = 'customer' }) {
  return jwt.sign(
    { sub: id, email, type, role },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn, issuer: 'foodie-hub-api' }
  );
}

function generateResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + config.resetToken.expiresMinutes * 60 * 1000);
  return { rawToken, tokenHash, expiresAt };
}

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

module.exports = {
  hashPassword,
  verifyPassword,
  signAccessToken,
  generateResetToken,
  hashResetToken,
  slugify,
};
