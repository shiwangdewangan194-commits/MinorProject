const { defineConfig } = require('@playwright/test');

const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5055';

module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  workers: 1,
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'node e2e/start-prod-server.js',
        url: `${baseURL}/api/health`,
        reuseExistingServer: false,
        timeout: 30000,
      },
  use: {
    baseURL,
    channel: 'msedge',
    headless: true,
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      args: ['--disable-gpu', '--no-sandbox'],
    },
  },
});
