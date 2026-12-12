const { defineConfig } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const authFile = path.resolve(__dirname, 'auth.json');

module.exports = defineConfig({
  testDir: './',
  testMatch: ['**/*TestScript.spec.js', '**/amazon_pay.spec.js'],
  timeout: 120 * 1000,
  fullyParallel: true,
  workers: 3,
  projects: [
    {
      name: 'chrome',
      use: { browserName: 'chromium', channel: 'chrome' },
    },
    {
      name: 'firefox',
      use: { browserName: 'firefox' },
    },
    {
      name: 'edge',
      use: { browserName: 'chromium', channel: 'msedge' },
    },
  ],
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }],
  ],
  use: {
    headless: false,
    viewport: { width: 1366, height: 800 },
    storageState: fs.existsSync(authFile) ? authFile : undefined,
    screenshot: 'only-on-failure',
    video: 'on',
    trace: 'retain-on-failure',
  },
});
