process.env.NODE_ENV = 'production';
process.env.PORT = '5055';
process.env.CLIENT_ORIGIN = 'http://localhost:5055';
process.env.COOKIE_SECURE = 'false';
process.env.AI_PROVIDER = 'mock';
process.env.SKIP_RATE_LIMIT = 'true';

require('../server/src/server');
