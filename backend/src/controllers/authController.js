const { config } = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const userModel = require('../models/userModel');
const adminModel = require('../models/adminModel');
const authService = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new AppError('An account with this email already exists. Please sign in.', 409);
  }

  const passwordHash = await authService.hashPassword(password);
  const user = await userModel.create({ fullName, email, phone, passwordHash });
  const token = authService.signAccessToken({
    id: user.id,
    email: user.email,
    type: 'user',
    role: 'customer',
  });

  res.status(201).json({
    success: true,
    message: 'Welcome to FOODIE HUB! Your account has been created.',
    data: { token, user },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await userModel.findByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  const valid = await authService.verifyPassword(password, user.password_hash);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  await userModel.updateLastLogin(user.id);
  const safeUser = await userModel.findByIdSafe(user.id);
  const token = authService.signAccessToken({
    id: user.id,
    email: user.email,
    type: 'user',
    role: 'customer',
  });

  res.json({
    success: true,
    message: `Welcome back, ${safeUser.full_name}!`,
    data: { token, user: safeUser },
  });
});

const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await adminModel.findByEmail(email);
  if (!admin || !admin.is_active) {
    throw new AppError('Invalid admin credentials.', 401);
  }

  const valid = await authService.verifyPassword(password, admin.password_hash);
  if (!valid) {
    throw new AppError('Invalid admin credentials.', 401);
  }

  await adminModel.updateLastLogin(admin.id);
  const safeAdmin = await adminModel.findByIdSafe(admin.id);
  const token = authService.signAccessToken({
    id: admin.id,
    email: admin.email,
    type: 'admin',
    role: admin.role,
  });

  res.json({
    success: true,
    message: 'Admin sign-in successful.',
    data: { token, admin: safeAdmin },
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

const adminMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { admin: req.admin } });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { fullName, phone, avatarUrl } = req.body;
  const updated = await userModel.updateProfile(req.user.id, {
    fullName,
    phone,
    avatarUrl: avatarUrl || req.user.avatar_url,
  });
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: updated },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userWithPass = await userModel.findByIdWithPassword(req.user.id);
  const valid = await authService.verifyPassword(currentPassword, userWithPass.password_hash);
  if (!valid) {
    throw new AppError('Your current password is incorrect.', 400);
  }
  const newHash = await authService.hashPassword(newPassword);
  await userModel.updatePassword(req.user.id, newHash);
  res.json({ success: true, message: 'Password changed successfully.' });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await userModel.findByEmail(email);

  // Always return a generic message so account existence cannot be enumerated
  const genericMessage =
    'If an account exists for this email, a password reset link has been generated.';

  if (!user || !user.is_active) {
    return res.json({ success: true, message: genericMessage });
  }

  const { rawToken, tokenHash, expiresAt } = authService.generateResetToken();
  await userModel.storeResetToken(user.id, tokenHash, expiresAt);

  const resetUrl = `${config.cors.frontendUrl}/reset-password?token=${rawToken}`;

  // In production, integrate Nodemailer / Resend / SendGrid to email resetUrl
  return res.json({
    success: true,
    message: genericMessage,
    ...(config.resetToken.exposeDevToken
      ? {
          devOnly: {
            note: 'Displayed only in development mode (EXPOSE_DEV_RESET_TOKEN=true). In production, send via email.',
            resetUrl,
            token: rawToken,
          },
        }
      : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const tokenHash = authService.hashResetToken(token);
  const record = await userModel.findValidResetToken(tokenHash);
  if (!record) {
    throw new AppError('This password reset link is invalid or has expired.', 400);
  }

  const passwordHash = await authService.hashPassword(newPassword);
  await userModel.updatePassword(record.user_id, passwordHash);
  await userModel.markResetTokenUsed(record.id);

  res.json({
    success: true,
    message: 'Your password has been reset successfully. You may now sign in.',
  });
});

module.exports = {
  register,
  login,
  adminLogin,
  me,
  adminMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};
