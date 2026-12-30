const crypto = require('crypto');
const { config } = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const otpModel = require('../models/otpModel');
const emailService = require('./emailService');

const MAX_ATTEMPTS = 5;
const VERIFIED_WINDOW_MINUTES = 15;

function sha256(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function generateSixDigitOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function safeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}

async function sendOrderVerificationOtp({ user, email, orderTotal }) {
  const targetEmail = String(email || user.email || '').trim().toLowerCase();
  if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
    throw new AppError('Please enter a valid email address to receive your OTP.', 400);
  }

  const otp = generateSixDigitOtp();
  const otpHash = sha256(`${user.id}:${targetEmail}:${otp}`);
  const expiresMinutes = config.resend.otpExpiresMinutes;
  const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

  await otpModel.createOtp({
    userId: user.id,
    email: targetEmail,
    otpHash,
    expiresAt,
  });

  await emailService.sendOrderOtpEmail({
    to: targetEmail,
    customerName: user.full_name || 'Foodie',
    otp,
    expiresMinutes,
    orderTotal,
  });

  return {
    email: targetEmail,
    expiresMinutes,
    expiresAt: expiresAt.toISOString(),
  };
}

async function verifyOrderOtp({ user, email, otp }) {
  const targetEmail = String(email || user.email || '').trim().toLowerCase();
  const cleanOtp = String(otp || '').trim();
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw new AppError('Please enter a valid 6-digit OTP.', 400);
  }

  const record = await otpModel.findLatestActiveForUser(user.id, targetEmail);
  if (!record) {
    throw new AppError('No active OTP found for this email. Please request a new OTP.', 400);
  }

  const rawExpiry = record.expires_at;
  const expiresAtDate =
    rawExpiry instanceof Date
      ? rawExpiry
      : new Date(String(rawExpiry).replace(' ', 'T') + (String(rawExpiry).endsWith('Z') ? '' : 'Z'));
  if (expiresAtDate < new Date()) {
    throw new AppError('This OTP has expired. Please request a new one.', 400);
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    throw new AppError('Too many invalid attempts. Please request a new OTP.', 429);
  }

  const candidateHash = sha256(`${user.id}:${targetEmail}:${cleanOtp}`);
  if (!safeEqualHex(candidateHash, record.otp_hash)) {
    await otpModel.incrementAttempts(record.id);
    const remaining = Math.max(MAX_ATTEMPTS - (record.attempts + 1), 0);
    throw new AppError(
      remaining > 0
        ? `Invalid OTP. You have ${remaining} attempt(s) left.`
        : 'Too many invalid attempts. Please request a new OTP.',
      400
    );
  }

  const verificationToken = crypto.randomBytes(24).toString('hex');
  const verificationTokenHash = sha256(verificationToken);
  const newExpiresAt = new Date(Date.now() + VERIFIED_WINDOW_MINUTES * 60 * 1000);

  await otpModel.markVerified(record.id, verificationTokenHash, newExpiresAt);

  return {
    verified: true,
    email: targetEmail,
    otpVerificationToken: verificationToken,
    expiresInMinutes: VERIFIED_WINDOW_MINUTES,
  };
}

async function assertValidVerificationToken(userId, verificationToken) {
  if (!verificationToken || String(verificationToken).trim().length < 20) {
    throw new AppError('Please verify your email with the 6-digit OTP before placing your order.', 400);
  }
  const tokenHash = sha256(String(verificationToken).trim());
  const record = await otpModel.findValidVerificationToken(userId, tokenHash);
  if (!record) {
    throw new AppError('Email OTP verification has expired or is invalid. Please verify again.', 400);
  }
  return record;
}

module.exports = {
  sha256,
  generateSixDigitOtp,
  sendOrderVerificationOtp,
  verifyOrderOtp,
  assertValidVerificationToken,
};
