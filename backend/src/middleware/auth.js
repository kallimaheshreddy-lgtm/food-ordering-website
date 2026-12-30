const jwt = require('jsonwebtoken');
const { verifyToken, createClerkClient } = require('@clerk/express');
const { config } = require('../config/env');
const { AppError, asyncHandler } = require('./errorHandler');
const userModel = require('../models/userModel');
const adminModel = require('../models/adminModel');

let clerkClient = null;
function getClerkClient() {
  if (!config.clerk.secretKey) return null;
  if (!clerkClient) {
    clerkClient = createClerkClient({ secretKey: config.clerk.secretKey });
  }
  return clerkClient;
}

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

async function resolveClerkUser(token) {
  const clerk = getClerkClient();
  if (!clerk) return null;

  const verified = await verifyToken(token, {
    secretKey: config.clerk.secretKey,
  });

  const clerkUserId = verified?.sub;
  if (!clerkUserId) return null;

  // Fast path: already synced to local SQL users table
  let user = await userModel.findByClerkId(clerkUserId);
  if (user) return user;

  // First login with Clerk: fetch profile from Clerk Backend API & link or create local row
  const clerkUser = await clerk.users.getUser(clerkUserId);
  const primaryEmail =
    clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
    clerkUser.emailAddresses?.[0]?.emailAddress ||
    `${clerkUserId}@clerk.local`;
  const fullName =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim() ||
    clerkUser.username ||
    primaryEmail.split('@')[0] ||
    'Foodie Guest';
  const phone = clerkUser.phoneNumbers?.[0]?.phoneNumber?.replace(/\D/g, '').slice(-10) || null;
  const avatarUrl = clerkUser.imageUrl || null;

  const existingByEmail = await userModel.findByEmail(primaryEmail);
  if (existingByEmail) {
    user = await userModel.linkClerkUserId(existingByEmail.id, clerkUserId, avatarUrl);
  } else {
    user = await userModel.createFromClerk({
      clerkUserId,
      fullName,
      email: primaryEmail,
      phone,
      avatarUrl,
    });
  }
  return user;
}

async function resolveCustomerFromToken(token) {
  // Check if token is a Clerk session JWT (issued by Clerk, not our local HMAC issuer)
  const decodedPreview = jwt.decode(token, { complete: false });
  const isLocalJwt = decodedPreview && decodedPreview.iss === 'foodie-hub-api';

  if (config.clerk.enabled && !isLocalJwt) {
    const clerkUser = await resolveClerkUser(token);
    if (!clerkUser) {
      throw new AppError('Invalid Clerk authentication token.', 401);
    }
    return clerkUser;
  }

  const decoded = jwt.verify(token, config.jwt.secret);
  if (decoded.type !== 'user') {
    throw new AppError('Invalid token scope for customer route.', 403);
  }
  return userModel.findByIdSafe(decoded.sub);
}

const authenticateUser = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication required. Please sign in.', 401);
  }

  const user = await resolveCustomerFromToken(token);
  if (!user) {
    throw new AppError('Account no longer exists.', 401);
  }
  if (!user.is_active) {
    throw new AppError('Your account has been deactivated. Please contact support.', 403);
  }

  req.user = user;
  next();
});

const optionalUser = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const user = await resolveCustomerFromToken(token);
    if (user && user.is_active) req.user = user;
  } catch {
    // Ignore invalid optional tokens
  }
  return next();
});

const authenticateAdmin = asyncHandler(async (req, _res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Admin authentication required.', 401);
  }

  const decoded = jwt.verify(token, config.jwt.secret);
  if (decoded.type !== 'admin') {
    throw new AppError('Forbidden: admin privileges required.', 403);
  }

  const admin = await adminModel.findByIdSafe(decoded.sub);
  if (!admin || !admin.is_active) {
    throw new AppError('Admin account is inactive or no longer exists.', 401);
  }

  req.admin = admin;
  next();
});

module.exports = { authenticateUser, optionalUser, authenticateAdmin };
