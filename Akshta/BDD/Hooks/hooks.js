const {
  BeforeAll,
  AfterAll,
  Before,
  After,
  Status,
} = require('@cucumber/cucumber');
const { chromium, firefox, webkit } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const AmazonFlightsActions = require('../../tests/PageAction/AmazonFlightsActions');
const AmazonPayActions = require('../../tests/PageAction/AmazonPayActions');
const AmazonProductActions = require('../../tests/PageAction/AmazonProductActions');
const AmazonHealthActions = require('../../tests/PageAction/AmazonHealthActions');
const AmazonBooksActions = require('../../tests/PageAction/AmazonBooksActions');
const {
  isAuthenticatedAmazonUrl,
  waitForAuthenticatedAmazonUrl,
} = require('../../scripts/amazon-auth');
const {
  getBrowserExecutable,
} = require('../../scripts/browser-support');

const authFile = path.resolve(__dirname, '../../reports/auth-state.json');
const screenshotRoot = path.resolve(__dirname, '../../screenshots');
const recordingRoot = path.resolve(__dirname, '../../screen-recordings');
const videoTempRoot = path.join(os.tmpdir(), 'amazon-scenarios-video');

const AUTH_REQUIRED_FEATURES = [
  'amazon-flights.feature',
  'amazon-pay.feature',
  'amazon-health.feature',
];

const browserTypes = {
  chromium,
  firefox,
  webkit,
  brave: chromium,
  edge: chromium,
};
let browser;
let browserName;
let authValidated = false;

function sanitizeArtifactName(value) {
  return String(value)
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100);
}

function getScenarioPaths(scenario) {
  const featureFile = path.basename(scenario.pickle.uri);
  const featureName = path.basename(featureFile, path.extname(featureFile));
  const scenarioName = sanitizeArtifactName(scenario.pickle.name);
  const scenarioId = sanitizeArtifactName(
    scenario.pickle.id || 'scenario'
  );
  const folderName = `${scenarioName}-${scenarioId.slice(-12)}`;

  const screenshotDir = path.join(
    screenshotRoot,
    browserName,
    featureName,
    folderName
  );
  const recordingDir = path.join(
    recordingRoot,
    browserName,
    featureName
  );
  const videoTempDir = path.join(
    videoTempRoot,
    browserName,
    `${process.pid}-${folderName}`
  );

  fs.mkdirSync(screenshotDir, { recursive: true });
  fs.mkdirSync(recordingDir, { recursive: true });
  fs.mkdirSync(videoTempDir, { recursive: true });

  return {
    screenshotDir,
    recordingFile: path.join(recordingDir, `${folderName}.webm`),
    videoTempDir,
  };
}

function createContextOptions(useAuthState = true) {
  const options = {
    viewport: { width: 1366, height: 900 },
  };

  if (useAuthState && fs.existsSync(authFile)) {
    options.storageState = authFile;
  }
  return options;
}

async function isAuthStateValid() {
  const context = await browser.newContext(createContextOptions(true));
  const page = await context.newPage();

  try {
    await page.goto(
      'https://www.amazon.in/apay/landing/mobile-prepaid',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );
    await page.waitForTimeout(1000);
    return isAuthenticatedAmazonUrl(
      page.url(),
      /\/apay\/landing\/mobile-prepaid\/?$/
    );
  } finally {
    await context.close();
  }
}

async function createAuthState() {
  if (process.env.HEADLESS === 'true') {
    throw new Error(
      'Amazon session in reports/auth-state.json is missing or expired. ' +
        'Run "npm run auth:refresh" once in a visible browser window to refresh the session.'
    );
  }

  const bootstrapContext = await browser.newContext(
    createContextOptions(true)
  );
  const bootstrapPage = await bootstrapContext.newPage();

  try {
    const flightsActions = new AmazonFlightsActions(bootstrapPage);
    await flightsActions.openAmazonHomeAndEnsureLogin();

    await bootstrapPage.goto(
      'https://www.amazon.in/apay/landing/mobile-prepaid',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );

    await waitForAuthenticatedAmazonUrl(
      bootstrapPage,
      /\/apay\/landing\/mobile-prepaid\/?$/,
      'Amazon Pay Mobile Recharge'
    );

    fs.mkdirSync(path.dirname(authFile), { recursive: true });
    await bootstrapContext.storageState({ path: authFile });
  } finally {
    await bootstrapContext.close();
  }
}

async function ensureAuthForFeature(scenario) {
  const requiresAuth = AUTH_REQUIRED_FEATURES.some((feature) =>
    scenario.pickle.uri.endsWith(feature)
  );
  if (!requiresAuth) {
    return false;
  }

  if (!authValidated) {
    authValidated = true;
    if (
      !fs.existsSync(authFile) ||
      (
        process.env.SKIP_AUTH_VALIDATION !== 'true' &&
        !(await isAuthStateValid())
      )
    ) {
      await createAuthState();
    }
  }
  return true;
}

BeforeAll({ timeout: 600000 }, async function () {
  browserName = process.env.BROWSER || 'chromium';
  if (!browserTypes[browserName]) {
    throw new Error(`Unsupported browser: ${browserName}`);
  }

  const isHeadless = process.env.HEADLESS === 'true';
  const launchOptions = {
    headless: isHeadless,
  };

  if (
    browserName === 'chromium' ||
    browserName === 'brave' ||
    browserName === 'edge'
  ) {
    const executablePath = getBrowserExecutable(browserName);
    launchOptions.args = ['--disable-gpu', '--start-maximized'];
    if (executablePath) {
      launchOptions.executablePath = executablePath;
    }
  } else {
    const executablePath = getBrowserExecutable(browserName);
    if (executablePath) {
      launchOptions.executablePath = executablePath;
    }
  }

  browser = await browserTypes[browserName].launch(launchOptions);
});

Before({ timeout: 300000 }, async function (scenario) {
  await ensureAuthForFeature(scenario);
  const { screenshotDir, recordingFile, videoTempDir } =
    getScenarioPaths(scenario);
  const contextOptions = createContextOptions(true);
  contextOptions.recordVideo = {
    dir: videoTempDir,
    size: { width: 1366, height: 900 },
  };

  this.browser = browser;
  this.context = await browser.newContext(contextOptions);
  this.page = await this.context.newPage();
  this.scenarioVideo = this.page.video();
  this.videoTempDir = videoTempDir;
  this.artifactDir = screenshotDir;
  this.browserName = browserName;
  this.scenarioStartScreenshot = path.join(
    screenshotDir,
    'scenario-start.png'
  );
  this.scenarioEndScreenshot = path.join(
    screenshotDir,
    'scenario-end.png'
  );
  this.scenarioFailureScreenshot = path.join(
    screenshotDir,
    'scenario-failure.png'
  );
  this.scenarioRecording = recordingFile;

  this.flightsActions = new AmazonFlightsActions(this.page);
  this.amazonPayActions = new AmazonPayActions(this.page);
  this.amazonProductActions = new AmazonProductActions(this.page);
  this.amazonHealthActions = new AmazonHealthActions(this.page);
  this.amazonBooksActions = new AmazonBooksActions(this.page);

  const isAmazonPayScenario = scenario.pickle.uri.endsWith(
    'amazon-pay.feature'
  );
  const isAmazonProductScenario = scenario.pickle.uri.endsWith(
    'amazon-product.feature'
  );
  const isAmazonHealthScenario = scenario.pickle.uri.endsWith(
    'amazon-health.feature'
  );
  const isAmazonPriceScenario = scenario.pickle.uri.endsWith(
    'amazon-price.feature'
  );
  const isAmazonBooksScenario = scenario.pickle.uri.endsWith(
    'amazon-books.feature'
  );

  if (isAmazonPriceScenario) {
    const AmazonPriceActions = require('../../tests/PageAction/AmazonPriceActions');
    this.amazonPriceActions = new AmazonPriceActions(this.page);
  }

  if (
    isAmazonPayScenario ||
    isAmazonProductScenario ||
    isAmazonHealthScenario ||
    isAmazonPriceScenario ||
    isAmazonBooksScenario
  ) {
    await this.page.goto('https://www.amazon.in/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  } else {
    await this.page.goto('https://www.amazon.in/flights', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await this.flightsActions.navigateToFlights(false);
  }

  await this.page
    .locator('#twotabsearchtextbox, #fl_lp_search button, h1, form')
    .first()
    .waitFor({ state: 'visible', timeout: 15000 })
    .catch(() => {});
  await this.page.waitForTimeout(400);

  await this.page.screenshot({
    path: this.scenarioStartScreenshot,
    fullPage: true,
    timeout: 60000,
  });
});

After(async function (scenario) {
  const activePage =
    this.page && !this.page.isClosed()
      ? this.page
      : this.amazonProductActions?.homePage &&
          !this.amazonProductActions.homePage.isClosed()
        ? this.amazonProductActions.homePage
        : null;

  const activeVideo = activePage?.video?.() || this.scenarioVideo;

  if (activePage) {
    await activePage
      .screenshot({
        path: this.scenarioEndScreenshot,
        fullPage: true,
        timeout: 60000,
      })
      .catch(() => {});

    if (scenario.result?.status === Status.FAILED) {
      await activePage
        .screenshot({
          path: this.scenarioFailureScreenshot,
          fullPage: true,
          timeout: 60000,
        })
        .catch(() => {});
      if (fs.existsSync(this.scenarioFailureScreenshot)) {
        const failureScreenshot = fs.readFileSync(
          this.scenarioFailureScreenshot
        );
        this.attach(failureScreenshot, 'image/png');
      }
    }
  }

  try {
    if (this.amazonProductActions) {
      await this.amazonProductActions.closeInvalidProductPage().catch(() => {});
    }

    if (this.page && !this.page.isClosed()) {
      await this.page.close().catch(() => {});
    }

    if (this.context) {
      await this.context.close().catch(() => {});
    }
  } finally {
    if (activeVideo) {
      try {
        await activeVideo.saveAs(this.scenarioRecording);
      } catch {
        // Fallback to primary page video if popup video was unavailable
        if (this.scenarioVideo && this.scenarioVideo !== activeVideo) {
          await this.scenarioVideo.saveAs(this.scenarioRecording).catch(() => {});
        }
      }
      await activeVideo.delete().catch(() => {});
      if (this.scenarioVideo && this.scenarioVideo !== activeVideo) {
        await this.scenarioVideo.delete().catch(() => {});
      }
    }

    if (this.videoTempDir) {
      fs.rmSync(this.videoTempDir, { recursive: true, force: true });
    }
  }
});

AfterAll(async function () {
  if (browser) {
    await browser.close();
  }
});
