const { Before, After, setDefaultTimeout, setWorldConstructor, Status, World } = require('@cucumber/cucumber');
const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs');
const path = require('path');
const AmazonCartActions = require('../pages/PageAction/AmazonCartActions.spec');
const WomensClothingActions = require('../pages/PageAction/WomensClothingActions.spec');
const AudibleActions = require('../pages/PageAction/AudibleActions.spec');
const AmazonBrowseActions = require('../pages/PageAction/AmazonBrowseActions.spec');
const AmazonFlightsActions = require('../pages/akshta/PageAction/AmazonFlightsActions');
const AmazonPayActions = require('../pages/akshta/PageAction/AmazonPayActions');
const AmazonProductActions = require('../pages/akshta/PageAction/AmazonProductActions');
const AmazonHealthActions = require('../pages/akshta/PageAction/AmazonHealthActions');
const AmazonPriceActions = require('../pages/akshta/PageAction/AmazonPriceActions');
const AmazonBooksActions = require('../pages/akshta/PageAction/AmazonBooksActions');
const { AmazonCustomerReviewsPage } = require('../pages/vrushali/bddPages/AmazonCustomerReviewsPage');
const { AmazonSearchFiltersPage } = require('../pages/vrushali/bddPages/AmazonSearchFiltersPage');
const { AmazonWishlistPage } = require('../pages/vrushali/bddPages/AmazonWishlistPage');
const { saveFailureScreenshot } = require('../utils/helpers');

class CustomWorld extends World {
  constructor(options) {
    super(options);
    this.browser = null;
    this.context = null;
    this.page = null;
    this.session = null;
    this.browserName = 'chromium';
    this.video = null;
    this.scenarioName = '';
    this.scenarioNote = '';
    this.previousCount = 0;
    this.previousSubtotal = 0;
    this.cartActions = null;
    this.womensActions = null;
    this.audibleActions = null;
    this.browseActions = null;
    this.flightsActions = null;
    this.amazonPayActions = null;
    this.amazonProductActions = null;
    this.amazonHealthActions = null;
    this.amazonPriceActions = null;
    this.amazonBooksActions = null;
    this.customerReviewsPage = null;
    this.searchFiltersPage = null;
    this.wishlistPage = null;
  }
}

setWorldConstructor(CustomWorld);
setDefaultTimeout(300 * 1000);

const AUTH_FILE = path.join(__dirname, '..', 'auth-state.json');
const SCREENSHOT_DIR = path.join(__dirname, '..', 'reports', 'screenshots');
const VIDEO_DIR = path.join(__dirname, '..', 'reports', 'videos');

Before(async function (scenario) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  fs.mkdirSync(path.join(__dirname, '..', 'reports'), { recursive: true });

  this.scenarioName = scenario.pickle.name;
  const headless = Boolean(this.parameters && this.parameters.headless);
  const browserParam = (this.parameters && this.parameters.browser) || process.env.BROWSER || 'chromium';
  this.browserName = browserParam.toLowerCase();

  const contextOptions = {
    viewport: { width: 1366, height: 768 },
  };

  if (fs.existsSync(AUTH_FILE)) {
    contextOptions.storageState = AUTH_FILE;
  }
  if (this.parameters && this.parameters.recordVideo) {
    fs.mkdirSync(VIDEO_DIR, { recursive: true });
    contextOptions.recordVideo = {
      dir: VIDEO_DIR,
      size: { width: 1366, height: 768 },
    };
  }

  const slowMo = headless ? 0 : 100;
  if (this.browserName === 'firefox') {
    this.browser = await firefox.launch({ headless, slowMo });
  } else if (this.browserName === 'webkit') {
    this.browser = await webkit.launch({ headless, slowMo });
  } else {
    this.browser = await chromium.launch({ channel: 'chrome', headless, slowMo });
  }

  this.context = await this.browser.newContext(contextOptions);
  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(45000);
  this.page.setDefaultNavigationTimeout(60000);
  this.video = this.page.video();

  this.session = { page: this.page, context: this.context };
  this.cartActions = new AmazonCartActions(this.page, this.context);
  this.womensActions = new WomensClothingActions(this.page, this.context);
  this.audibleActions = new AudibleActions(this.page, this.context);
  this.browseActions = new AmazonBrowseActions(this.page);

  this.flightsActions = new AmazonFlightsActions(this.page);
  this.amazonPayActions = new AmazonPayActions(this.page);
  this.amazonProductActions = new AmazonProductActions(this.page);
  this.amazonHealthActions = new AmazonHealthActions(this.page);
  this.amazonPriceActions = new AmazonPriceActions(this.page);
  this.amazonBooksActions = new AmazonBooksActions(this.page);

  this.customerReviewsPage = new AmazonCustomerReviewsPage(this.page);
  this.searchFiltersPage = new AmazonSearchFiltersPage(this.page);
  this.wishlistPage = new AmazonWishlistPage(this.page);
});

After(async function (scenario) {
  try {
    const status = scenario.result ? scenario.result.status : Status.UNKNOWN;
    const tag = status === Status.PASSED ? 'PASS' : 'FAIL';
    const note = this.scenarioNote ? ` (${this.scenarioNote})` : '';
    console.log(`[${this.browserName}] [${tag}] ${this.scenarioName}${note}`);

    const switchedPage = [
      this.cartActions,
      this.womensActions,
      this.audibleActions,
      this.addressActions,
      this.flightsActions,
      this.amazonPayActions,
      this.amazonProductActions,
      this.amazonHealthActions,
      this.amazonBooksActions,
      this.action,
      this.session,
    ]
      .map((action) => (action && action.page ? action.page : null))
      .find((actionPage) => actionPage && actionPage !== this.page && !actionPage.isClosed());

    const openPages = this.context ? this.context.pages().filter((p) => !p.isClosed()) : [];
    const activePage = switchedPage || openPages[openPages.length - 1] || this.page;
    if (status === Status.FAILED) {
      const buffer = await saveFailureScreenshot(
        activePage,
        `${this.browserName}_${this.scenarioName}`,
        SCREENSHOT_DIR
      );
      if (buffer && this.attach) {
        await this.attach(buffer, 'image/png');
      }
    }
  } finally {
    if (this.context) await this.context.close().catch(() => {});
    if (this.video) {
      const videoPath = await this.video.path();
      console.log(`[${this.browserName}] [VIDEO] ${videoPath}`);
    }
    if (this.browser) await this.browser.close().catch(() => {});
  }
});
