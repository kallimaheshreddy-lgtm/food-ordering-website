const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parseList = (value, fallback = []) => {
  if (!value) return fallback;
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const isProduction = process.env.NODE_ENV === 'production';

const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT) || 5000,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'foodie_hub',
    ssl: process.env.DB_SSL === 'true',
    sslCa: process.env.DB_SSL_CA
      ? fs.readFileSync(path.resolve(process.env.DB_SSL_CA), 'utf8')
      : undefined,
  },
  jwt: {
    secret: process.env.JWT_SECRET || (isProduction ? '' : 'foodie-hub-dev-only-change-in-production-key'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  clerk: {
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY || '',
    secretKey: process.env.CLERK_SECRET_KEY || '',
    enabled: Boolean(process.env.CLERK_SECRET_KEY),
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
    fromEmail: process.env.RESEND_FROM_EMAIL || 'FOODIE HUB <onboarding@resend.dev>',
    otpExpiresMinutes: Number(process.env.ORDER_OTP_EXPIRES_MINUTES) || 5,
    enabled: Boolean(process.env.RESEND_API_KEY),
  },
  cors: {
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    allowedOrigins: parseList(
      process.env.CORS_ORIGINS,
      ['http://localhost:5173', 'http://127.0.0.1:5173']
    ),
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  },
  pricing: {
    deliveryFee: Number(process.env.DELIVERY_FEE ?? 40),
    freeDeliveryThreshold: Number(process.env.FREE_DELIVERY_THRESHOLD ?? 499),
  },
  resetToken: {
    expiresMinutes: Number(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 30,
    exposeDevToken: !isProduction && process.env.EXPOSE_DEV_RESET_TOKEN !== 'false',
  },
};

function assertRequiredConfig() {
  if (!config.jwt.secret || config.jwt.secret.length < 24) {
    throw new Error('JWT_SECRET must be set and at least 24 characters long.');
  }
}

module.exports = { config, assertRequiredConfig };
