require('dotenv').config();

const path        = require('path');
const express     = require('express');
const cors        = require('cors');
const helmet      = require('helmet');
const compression = require('compression');
const morgan      = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const swaggerUi   = require('swagger-ui-express');

const routes       = require('./src/routes');
const errorHandler = require('./src/middlewares/errorHandler');
const requestId    = require('./src/middlewares/requestId');
const { connectDB, disconnectDB } = require('./src/config/db');
const { swaggerSpec } = require('./src/config/swagger');
const logger       = require('./src/utils/logger');

// ─── Env validation ───────────────────────────────────────────────────────────
const REQUIRED_ENV = ['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];
const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
  console.error('Missing required environment variables: ' + missing.join(', '));
  process.exit(1);
}

const MIN_SECRET_LENGTH = 32;
['JWT_SECRET', 'JWT_REFRESH_SECRET'].forEach((key) => {
  if ((process.env[key] || '').length < MIN_SECRET_LENGTH) {
    console.error(`${key} must be at least ${MIN_SECRET_LENGTH} characters.`);
    process.exit(1);
  }
});

if (process.env.JWT_SECRET === process.env.JWT_REFRESH_SECRET) {
  console.error('JWT_SECRET and JWT_REFRESH_SECRET must be different values');
  process.exit(1);
}

const isProd = process.env.NODE_ENV === 'production';
const CLIENT_DIR = path.join(__dirname, 'public');

// ─── App setup ────────────────────────────────────────────────────────────────
const app = express();

// Security headers — relax CSP in production so the React SPA can load
app.use(helmet({
  contentSecurityPolicy: isProd ? {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc:     ["'self'", 'https://fonts.gstatic.com'],
      imgSrc:      ["'self'", 'data:', 'https:'],
      connectSrc:  ["'self'"],
      workerSrc:   ["'self'", 'blob:'],
    },
  } : false,  // dev: no CSP — avoids blocking Vite HMR / eval
}));
app.disable('x-powered-by');

// CORS — only needed when frontend is on a different origin (i.e. dev)
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : true;
app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  credentials: true,
}));

// Request ID (before logging so it appears in logs)
app.use(requestId);

// Body parsing + NoSQL injection protection
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use((req, res, next) => {
  if (req.body)   req.body   = mongoSanitize.sanitize(req.body);
  if (req.params) req.params = mongoSanitize.sanitize(req.params);
  next();
});

// HTTP logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(isProd ? 'combined' : 'dev', {
    stream: { write: (msg) => logger.http(msg.trim()) },
  }));
}

// ─── Static frontend (production only) ───────────────────────────────────────
if (isProd) {
  app.use(express.static(CLIENT_DIR));
}

// ─── API docs ─────────────────────────────────────────────────────────────────
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Smart Mess API',
  swaggerOptions: { persistAuthorization: true },
}));

// ─── Ensure DB connected (critical for Vercel serverless) ────────────────────
// In serverless each cold-start runs connectDB() but the request may arrive
// before the connection resolves. This middleware awaits it every time.
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    logger.error('DB connection failed on request', { err });
    res.status(503).json({ message: 'Database unavailable, please try again.' });
  }
});

// ─── API routes + error handler ──────────────────────────────────────────────
app.use('/', routes);
app.use(errorHandler);

// ─── SPA fallback (production only) ──────────────────────────────────────────
// Must come AFTER API routes so /api/* 404s are still JSON, not HTML.
if (isProd) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
  });
}

// ─── Server startup ──────────────────────────────────────────────────────────
const PORT = Number(process.env.PORT) || 4000;
let server;

connectDB()
  .then(() => {
    server = app.listen(PORT, () => {
      logger.info(`Smart Mess API listening on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
      if (isProd) {
        logger.info(`Frontend served at http://localhost:${PORT}`);
      }
      logger.info(`API docs at http://localhost:${PORT}/api/docs`);
    });
  })
  .catch((err) => {
    logger.error('Failed to connect to database', { err });
    process.exit(1);
  });

// ─── Graceful shutdown ───────────────────────────────────────────────────────
async function shutdown(signal) {
  logger.info(`${signal} received. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      logger.info('Server closed');
      process.exit(0);
    });
    setTimeout(() => { process.exit(1); }, 10_000);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('uncaughtException',  (err)    => { logger.error('Uncaught exception',  { err });    process.exit(1); });
process.on('unhandledRejection', (reason) => { logger.error('Unhandled rejection', { reason }); process.exit(1); });

module.exports = app;
