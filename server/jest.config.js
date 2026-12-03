module.exports = {
  testEnvironment: 'node',
  verbose: true,
  testMatch: ['**/src/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js', '!src/tests/**', '!src/db/migrations/**', '!src/server.js'],
  coverageThreshold: {
    './src/services/': {
      lines: 80,
    },
    './src/middleware/': {
      lines: 80,
    },
  },
  clearMocks: true,
  restoreMocks: true,
};
