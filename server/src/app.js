const fs = require('fs');
const path = require('path');
const express = require('express');
const crypto = require('crypto');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const session = require('express-session');
const env = require('./config/env');
const { createSessionStore } = require('./config/db');
const AppError = require('./utils/appError');
const routes = require('./routes');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

const SESSION_COOKIE_NAME = env.SESSION_COOKIE_NAME;

function getSessionCookieOptions() {
  return env.getSessionCookieOptions();
}

function getSessionCookieClearOptions() {
  return env.getSessionCookieClearOptions();
}

function buildCspDirectives() {
  const allowedOrigins = env.ALLOWED_ORIGINS;
  const isProd = env.isProduction;

  return {
    defaultSrc: ["'self'"],
    scriptSrc: isProd ? ["'self'"] : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", 'data:', 'blob:'],
    connectSrc: isProd
      ? ["'self'", ...allowedOrigins]
      : ["'self'", ...allowedOrigins, 'ws:', 'wss:'],
    fontSrc: ["'self'", 'data:'],
    objectSrc: ["'none'"],
    baseUri: ["'self'"],
    formAction: ["'self'"],
    frameAncestors: ["'none'"],
    upgradeInsecureRequests: isProd && env.COOKIE_SECURE ? [] : null,
  };
}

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

  // 3. Environment-aware Security Headers (Helmet CSP)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: buildCspDirectives(),
      },
      crossOriginEmbedderPolicy: false,
    })
  );

  // 4. Strict CORS configuration driven by CLIENT_ORIGIN in all environments
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.ALLOWED_ORIGINS.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          AppError.forbidden('Origin is not allowed by CORS policy.', 'CORS_NOT_ALLOWED')
        );
      },
      credentials: true,
    })
  );

  // 5. Body Parsers
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // 6. Request Logging with Morgan (silent in test)
  if (!env.isTest) {
    morgan.token('req-id', (req) => req.id);
    app.use(
      morgan('[:date[iso]] [:req-id] :method :url :status :res[content-length] - :response-time ms')
    );
  }

  // 7. Express Session
  const sessionStore = createSessionStore();
  app.locals.sessionStore = sessionStore;
  app.use(
    session({
      name: SESSION_COOKIE_NAME,
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      store: sessionStore,
      cookie: getSessionCookieOptions(),
    })
  );

  // 8. API Routes
  app.use('/api', routes);

  // 9. 404 Handler for undefined API routes
  app.use('/api/*', notFound);

  // 10. Serve built client bundle in production when present
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');
  if (env.isProduction && fs.existsSync(clientIndexHtml)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(clientIndexHtml);
    });
  }

  // 11. Global Error Handler
  app.use(errorHandler);

  return app;
}

createApp.SESSION_COOKIE_NAME = SESSION_COOKIE_NAME;
createApp.getSessionCookieOptions = getSessionCookieOptions;
createApp.getSessionCookieClearOptions = getSessionCookieClearOptions;

module.exports = createApp;
