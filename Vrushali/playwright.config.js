const fs = require('fs');
const path = require('path');

const tempDir = process.env.PLAYWRIGHT_TEMP_DIR;
if (tempDir) {
  fs.mkdirSync(tempDir, { recursive: true });
  process.env.TEMP = tempDir;
  process.env.TMP = tempDir;
}

const { defineConfig } = require('@playwright/test');
const authFile = path.resolve(__dirname, 'auth.json');
const captureArtifacts = process.env.PLAYWRIGHT_CAPTURE_ARTIFACTS === 'true';
const outputDir = process.env.PLAYWRIGHT_OUTPUT_DIR || 'test-results';
const reportDir = process.env.PLAYWRIGHT_REPORT_DIR || 'reports/playwright-report';
const extentReportDir = path.resolve(__dirname, 'reports', 'extent-report');

module.exports = defineConfig({
  testDir: './',
  testMatch: ['**/*TestScript.spec.js', '**/amazon_pay.spec.js'],
  outputDir,
  timeout: 120 * 1000,
  fullyParallel: true,
  workers: 1,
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
    ['html', { outputFolder: reportDir, open: 'never' }],
    [
      path.resolve(__dirname, 'tests', 'utils', 'extent-reporter.js'),
      {
        outputDir: extentReportDir,
        projectName: 'Manual Automation Testing Project',
        suiteName: 'Vrushali Playwright Automation Suite',
      },
    ],
  ],
  use: {
    headless: false,
    viewport: { width: 1366, height: 800 },
    storageState: fs.existsSync(authFile) ? authFile : undefined,
    screenshot: 'only-on-failure',
    video: captureArtifacts ? 'retain-on-failure' : 'off',
    trace: captureArtifacts ? 'retain-on-failure' : 'off',
  },
});
