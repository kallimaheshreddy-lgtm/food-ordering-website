const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { config } = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { sanitizeRequest } = require('./middleware/sanitize');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const routes = require('./routes');

const app = express();

// Trust proxy for Render / reverse proxy deployments (ensures accurate rate limiting & HTTPS)
app.set('trust proxy', 1);

// Secure HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  })
);

// Strict CORS configuration
const allowedOrigins = new Set([
  ...config.cors.allowedOrigins,
  config.cors.frontendUrl,
].filter(Boolean));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || (!config.isProduction && origin.startsWith('http://localhost:'))) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers with size limit to prevent payload abuse
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Request logging
if (!config.isProduction) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Sanitize incoming payloads against XSS/prototype pollution
app.use(sanitizeRequest);

// General API rate limiting
app.use('/api', apiLimiter);

// Root banner
app.get('/', (_req, res) => {
  res.json({
    name: 'FOODIE HUB REST API',
    version: '1.0.0',
    status: 'running',
    health: '/api/health',
  });
});

// Mount API routes
app.use('/api', routes);

// 404 & Central Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
