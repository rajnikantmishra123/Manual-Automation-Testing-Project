const {
  BeforeAll,
  AfterAll,
  Before,
  After,
  Status,
} = require('@cucumber/cucumber');
const { chromium, firefox, webkit } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const AmazonFlightsActions = require('../../tests/PageAction/AmazonFlightsActions');
const AmazonPayActions = require('../../tests/PageAction/AmazonPayActions');
const AmazonProductActions = require('../../tests/PageAction/AmazonProductActions');
const AmazonHealthActions = require('../../tests/PageAction/AmazonHealthActions');
const AmazonBooksActions = require('../../tests/PageAction/AmazonBooksActions');
const {
  findFfmpegExecutable,
  startWholeScreenRecording,
  stopWholeScreenRecording,
} = require('../../scripts/desktop-recording');
const {
  getBrowserExecutable,
} = require('../../scripts/browser-support');

const authFile = path.resolve(__dirname, '../../reports/auth-state.json');
const artifactRoot = path.resolve(__dirname, '../../test-artifacts');

const browserTypes = {
  chromium,
  firefox,
  webkit,
  brave: chromium,
  edge: chromium,
};
let browser;
let browserName;
let suiteStartTime;
let suiteRecording;
let suiteRecordingFile;
let scenarioSegments = [];

function trimScenarioRecording(segment) {
  const ffmpegExecutable = findFfmpegExecutable();
  if (!ffmpegExecutable) {
    throw new Error('FFmpeg executable was not found');
  }

  const startSeconds = segment.startOffset / 1000;
  const durationSeconds = Math.max(
    (segment.endOffset - segment.startOffset) / 1000,
    0.1
  );

  return new Promise((resolve, reject) => {
    const child = spawn(
      ffmpegExecutable,
      [
        '-y',
        '-ss',
        String(startSeconds),
        '-i',
        suiteRecordingFile,
        '-t',
        String(durationSeconds),
        '-c',
        'copy',
        segment.outputFile,
      ],
      {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'ignore'],
      }
    );

    child.once('error', reject);
    child.once('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(
          new Error(
            `Failed to trim recording for ${segment.scenarioName}`
          )
        );
      }
    });
  });
}

function sanitizeArtifactName(value) {
  return String(value)
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100);
}

function createScenarioFolder(scenario) {
  const featureFile = path.basename(scenario.pickle.uri);
  const featureName = path.basename(featureFile, path.extname(featureFile));
  const scenarioName = sanitizeArtifactName(scenario.pickle.name);
  const scenarioId = sanitizeArtifactName(
    scenario.pickle.id || 'scenario'
  );
  const folderName = `${scenarioName}-${scenarioId.slice(-12)}`;
  const artifactDir = path.join(
    artifactRoot,
    browserName,
    featureName,
    folderName
  );
  fs.mkdirSync(artifactDir, { recursive: true });
  return artifactDir;
}

function createContextOptions() {
  const options = {
    viewport: { width: 1366, height: 900 },
  };

  if (fs.existsSync(authFile)) {
    options.storageState = authFile;
  }
  return options;
}

async function waitForWindowLayout() {
  if (
    process.env.COMBINED_RECORDING !== 'true' ||
    !process.env.BROWSER_LAYOUT_READY_FILE
  ) {
    return;
  }

  const deadline = Date.now() + 60000;
  while (!fs.existsSync(process.env.BROWSER_LAYOUT_READY_FILE)) {
    if (Date.now() >= deadline) {
      throw new Error(
        'Timed out waiting for combined browser window layout'
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
}

BeforeAll({ timeout: 600000 }, async function () {
  browserName = process.env.BROWSER || 'chromium';
  if (!browserTypes[browserName]) {
    throw new Error(`Unsupported browser: ${browserName}`);
  }

  const isHeadless = process.env.HEADLESS !== 'false';
  const launchOptions = {
    headless: isHeadless,
  };

  if (
    browserName === 'chromium' ||
    browserName === 'brave' ||
    browserName === 'edge'
  ) {
    const executablePath = getBrowserExecutable(browserName);
    launchOptions.args = ['--disable-gpu'];
    if (process.env.COMBINED_RECORDING !== 'true') {
      launchOptions.args.unshift('--start-maximized');
    }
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
  await waitForWindowLayout();

  if (fs.existsSync(authFile)) {
    if (process.env.SKIP_SCREEN_RECORDING === 'true') {
      suiteStartTime = Date.now();
      return;
    }

    suiteStartTime = Date.now();
    suiteRecordingFile = path.join(
      artifactRoot,
      browserName,
      'full-screen-recording.webm'
    );
    fs.mkdirSync(path.dirname(suiteRecordingFile), {
      recursive: true,
    });
    suiteRecording = startWholeScreenRecording(
      suiteRecordingFile
    );
    return;
  }

  const bootstrapContext = await browser.newContext(
    createContextOptions()
  );
  const bootstrapPage = await bootstrapContext.newPage();
  const flightsActions = new AmazonFlightsActions(bootstrapPage);
  await flightsActions.openAmazonHomeAndEnsureLogin();

  fs.mkdirSync(path.dirname(authFile), { recursive: true });
  await bootstrapContext.storageState({ path: authFile });
  await bootstrapContext.close();

  if (process.env.SKIP_SCREEN_RECORDING === 'true') {
    suiteStartTime = Date.now();
    return;
  }

  suiteStartTime = Date.now();
  suiteRecordingFile = path.join(
    artifactRoot,
    browserName,
    'full-screen-recording.webm'
  );
  fs.mkdirSync(path.dirname(suiteRecordingFile), {
    recursive: true,
  });
  suiteRecording = startWholeScreenRecording(
    suiteRecordingFile
  );
});

Before(async function (scenario) {
  const artifactDir = createScenarioFolder(scenario);
  this.browser = browser;
  this.context = await browser.newContext(
    createContextOptions()
  );
  this.page = await this.context.newPage();
  this.artifactDir = artifactDir;
  this.browserName = browserName;
  this.scenarioStartScreenshot = path.join(
    artifactDir,
    'scenario-start.png'
  );
  this.scenarioEndScreenshot = path.join(
    artifactDir,
    'scenario-end.png'
  );
  this.scenarioFailureScreenshot = path.join(
    artifactDir,
    'scenario-failure.png'
  );
  this.scenarioRecording = path.join(
    artifactDir,
    'screen-recording.webm'
  );
  this.scenarioSegment = {
    scenarioName: scenario.pickle.name,
    startOffset: Date.now() - suiteStartTime,
    endOffset: null,
    outputFile: this.scenarioRecording,
  };
  scenarioSegments.push(this.scenarioSegment);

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
    });
  } else {
    await this.page.goto('https://www.amazon.in/flights', {
      waitUntil: 'domcontentloaded',
    });
    await this.flightsActions.navigateToFlights(false);
  }

  await this.page.screenshot({
    path: this.scenarioStartScreenshot,
    fullPage: true,
  });
});

After(async function (scenario) {
  if (this.amazonProductActions) {
    await this.amazonProductActions.closeInvalidProductPage();
  }

  if (this.page && !this.page.isClosed()) {
    await this.page.screenshot({
      path: this.scenarioEndScreenshot,
      fullPage: true,
    });

    if (scenario.result?.status === Status.FAILED) {
      await this.page.screenshot({
        path: this.scenarioFailureScreenshot,
        fullPage: true,
      });
      const failureScreenshot = fs.readFileSync(
        this.scenarioFailureScreenshot
      );
      this.attach(failureScreenshot, 'image/png');
    }
  }

  this.scenarioSegment.endOffset =
    Date.now() - suiteStartTime;

  if (this.page && !this.page.isClosed()) {
    await this.page.close();
  }

  if (this.context) {
    await this.context.close();
  }
});

AfterAll(async function () {
  if (process.env.SKIP_SCREEN_RECORDING !== 'true') {
    await stopWholeScreenRecording(suiteRecording);

    for (const segment of scenarioSegments) {
      await trimScenarioRecording(segment);
    }
  }

  if (browser) {
    await browser.close();
  }
});
