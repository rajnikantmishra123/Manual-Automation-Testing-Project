const { Before, After, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { saveScreenshot, logStatus } = require('../../util/helpers');

// Load .env variables if .env exists (built into Node 24)
const envPath = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

// 180 seconds timeout to comfortably allow multi-dataset Data-Driven steps
setDefaultTimeout(180000);

const AUTH_FILE = path.join(__dirname, '..', '..', process.env.AUTH_FILE || 'auth-state.json');

Before(async function (scenario) {
  const isHeadless = process.env.HEADLESS === 'true';

  this.browser = await chromium.launch({
    headless: isHeadless,
    slowMo: isHeadless ? 0 : 200
  });

  const contextOptions = {
    viewport: { width: 1280, height: 800 }
  };

  // Load saved signed-in state from auth-state.json so every test stays signed in
  if (fs.existsSync(AUTH_FILE)) {
    contextOptions.storageState = AUTH_FILE;
  }

  this.context = await this.browser.newContext(contextOptions);
  this.page = await this.context.newPage();
  logStatus('INFO', `Starting scenario: ${scenario.pickle.name}`);
});

After(async function (scenario) {
  const isFailed = scenario.result && scenario.result.status === 'FAILED';
  const statusLabel = isFailed ? 'FAIL' : 'PASS';
  logStatus(statusLabel, scenario.pickle.name);

  if (this.page) {
    const filePath = await saveScreenshot(this.page, `${statusLabel}_${scenario.pickle.name}_${Date.now()}`);
    if (typeof this.attach === 'function' && fs.existsSync(filePath)) {
      this.attach(fs.readFileSync(filePath), 'image/png');
    }
  }

  if (this.page) await this.page.close();
  if (this.context) await this.context.close();
  if (this.browser) await this.browser.close();
});
