// @ts-check
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  retries: 0,
  use: {
    channel: 'chrome',
    headless: false,
    viewport: { width: 1366, height: 768 },
    screenshot: 'only-on-failure',
  },
});
