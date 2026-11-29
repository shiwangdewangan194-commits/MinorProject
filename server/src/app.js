const express = require('express');
const crypto = require('crypto');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const session = require('express-session');
const env = require('./config/env');
const { createSessionStore } = require('./config/db');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

function createApp() {
  const app = express();

  // 1. Trust proxy for rate limiting / secure cookies behind proxies
  app.set('trust proxy', 1);

  // 2. Request ID assignment
  app.use((req, res, next) => {
    req.id = req.headers['x-request-id'] || crypto.randomUUID();
    res.setHeader('X-Request-Id', req.id);
    next();
  });

  // 3. Security headers (Helmet) with permissive CSP for Vite dev & prod
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'", env.CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173'],
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: env.isProduction ? [] : null,
        },
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // 4. CORS configuration
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const allowed = [env.CLIENT_ORIGIN, 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:5000'];
        if (allowed.includes(origin) || !env.isProduction) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  // 5. Body Parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 6. Request Logging with Morgan (silent in test)
  if (process.env.NODE_ENV !== 'test') {
    morgan.token('req-id', (req) => req.id);
    app.use(morgan('[:date[iso]] [:req-id] :method :url :status :res[content-length] - :response-time ms'));
  }

  // 7. Express Session
  const sessionStore = createSessionStore();
  app.use(
    session({
      name: 'connect.sid',
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      store: sessionStore,
      cookie: {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: 'lax',
        maxAge: 8 * 60 * 60 * 1000, // 8 hours
      },
    })
  );

  // 8. API Routes
  app.use('/api', routes);

  // 9. 404 Handler for undefined API routes
  app.use('/api/*', notFound);

  // 10. Global Error Handler
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
