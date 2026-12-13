const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/TestScript',
  workers: 1,
  timeout: 120000,
  expect: {
    timeout: 15000
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }]
  ],
  use: {
    baseURL: 'https://www.amazon.in',
    headless: false,
    viewport: { width: 1366, height: 768 },
    actionTimeout: 15000,
    navigationTimeout: 45000,
    screenshot: 'on',
    video: 'on',
    trace: 'retain-on-failure'
  },
  projects: [
    {
      name: 'chrome',
      use: {
        browserName: 'chromium',
        channel: 'chrome'
      }
    },
    {
      name: 'firefox',
      use: {
        browserName: 'firefox'
      }
    },
    {
      name: 'webkit',
      use: {
        browserName: 'webkit'
      }
    }
  ]
});
