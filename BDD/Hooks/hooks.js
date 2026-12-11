const { Before, After, setDefaultTimeout, Status } = require('@cucumber/cucumber');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const AmazonCartActions = require('../../tests/PageAction/AmazonCartActions.spec');
const { saveFailureScreenshot } = require('../../util/helpers');

setDefaultTimeout(180 * 1000);

const AUTH_FILE = path.join(__dirname, '..', '..', 'auth-state.json');
const SCREENSHOT_DIR = path.join(__dirname, '..', '..', 'screenshots');

Before(async function (scenario) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  fs.mkdirSync(path.join(__dirname, '..', '..', 'reports'), { recursive: true });

  this.scenarioName = scenario.pickle.name;
  const headless = Boolean(this.parameters && this.parameters.headless);

  const contextOptions = {
    viewport: { width: 1366, height: 768 },
  };

  // Load saved login session automatically if user has signed in via `npm run auth:save`
  if (fs.existsSync(AUTH_FILE)) {
    contextOptions.storageState = AUTH_FILE;
  }

  this.browser = await chromium.launch({
    channel: 'chrome',
    headless,
    slowMo: headless ? 0 : 100,
  });

  this.context = await this.browser.newContext(contextOptions);
  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(45000);
  this.page.setDefaultNavigationTimeout(60000);

  this.cartActions = new AmazonCartActions(this.page, this.context);
});

After(async function (scenario) {
  try {
    const status = scenario.result ? scenario.result.status : Status.UNKNOWN;
    const tag = status === Status.PASSED ? 'PASS' : 'FAIL';
    const note = this.scenarioNote ? ` (${this.scenarioNote})` : '';
    console.log(`[${tag}] ${this.scenarioName}${note}`);

    const activePage = this.cartActions ? this.cartActions.page : this.page;
    if (status === Status.FAILED) {
      const buffer = await saveFailureScreenshot(activePage, this.scenarioName, SCREENSHOT_DIR);
      if (buffer && this.attach) {
        await this.attach(buffer, 'image/png');
      }
    }
  } finally {
    if (this.context) await this.context.close().catch(() => {});
    if (this.browser) await this.browser.close().catch(() => {});
  }
});
