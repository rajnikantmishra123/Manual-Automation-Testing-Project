const { defineConfig } = require('playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  use: {
    baseURL: 'https://www.amazon.in',
    headless: false,
    storageState: 'auth-state.json',
    screenshot: 'only-on-failure'
  }
});
