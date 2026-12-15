const { defineConfig } = require('playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  timeout: 60000,
  projects: [
    {
      name: 'chromium',
      use: {
        browserName: 'chromium',
        baseURL: 'https://www.amazon.in',
        headless: false,
        storageState: 'auth-state.json',
        screenshot: 'only-on-failure',
        video: 'on'
      }
    },
    {
      name: 'firefox',
      use: {
        browserName: 'firefox',
        baseURL: 'https://www.amazon.in',
        headless: false,
        storageState: 'auth-state.json',
        screenshot: 'only-on-failure',
        video: 'on'
      }
    },
    {
      name: 'webkit',
      use: {
        browserName: 'webkit',
        baseURL: 'https://www.amazon.in',
        headless: false,
        storageState: 'auth-state.json',
        screenshot: 'only-on-failure',
        video: 'on'
      }
    }
  ]
});
