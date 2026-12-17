const { Before, After, setDefaultTimeout } = require('@cucumber/cucumber');
const { chromium, firefox, webkit } = require('playwright');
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
const MUSIC_AUTH_FILE = path.join(
  __dirname,
  '..',
  '..',
  process.env.MUSIC_AUTH_FILE || 'auth-music-state.json'
);
const VIDEO_DIR = path.join(__dirname, '..', '..', 'videos');

function getSafeName(name) {
  return name.replace(/[^a-zA-Z0-9_-]/g, '_');
}

async function saveScenarioVideo(page, context, statusLabel, browserName, scenarioName) {
  if (!page) return null;

  const video = page.video();
  if (!video) return null;

  await context.close();

  const temporaryVideoPath = await video.path();
  if (!temporaryVideoPath || !fs.existsSync(temporaryVideoPath)) return null;

  fs.mkdirSync(VIDEO_DIR, { recursive: true });
  const fileName = `${statusLabel}_${browserName}_${getSafeName(scenarioName)}_${Date.now()}.webm`;
  const finalVideoPath = path.join(VIDEO_DIR, fileName);
  fs.renameSync(temporaryVideoPath, finalVideoPath);

  logStatus('INFO', `Video saved: ${finalVideoPath}`);
  return finalVideoPath;
}

Before(async function (scenario) {
  const isHeadless = process.env.HEADLESS === 'true';
  const browserName = (process.env.BROWSER || 'chromium').toLowerCase();
  const browserTypes = { chromium, firefox, webkit };
  const browserType = browserTypes[browserName];

  if (!browserType) {
    throw new Error(
      `Unsupported browser "${browserName}". Use chromium, firefox, or webkit.`
    );
  }

  this.browser = await browserType.launch({
    headless: isHeadless,
    slowMo: isHeadless ? 0 : 200
  });
  this.browserName = browserName;

  const contextOptions = {
    viewport: { width: 1280, height: 800 },
    recordVideo: {
      dir: VIDEO_DIR,
      size: { width: 1280, height: 800 }
    }
  };

  // Load saved signed-in state from auth-state.json so every test stays signed in
  const isMusicScenario =
    /AMZ_MUSIC/i.test(scenario.pickle.name) ||
    scenario.pickle.tags.some((tag) => tag.name === '@music');
  const selectedAuthFile = isMusicScenario ? MUSIC_AUTH_FILE : AUTH_FILE;

  if (fs.existsSync(selectedAuthFile)) {
    contextOptions.storageState = selectedAuthFile;
  }

  this.context = await this.browser.newContext(contextOptions);
  this.page = await this.context.newPage();
  logStatus(
    'INFO',
    `Starting scenario [${browserName}]: ${scenario.pickle.name}`
  );
});

After(async function (scenario) {
  const isFailed = scenario.result && scenario.result.status === 'FAILED';
  const statusLabel = isFailed ? 'FAIL' : 'PASS';
  logStatus(statusLabel, `[${this.browserName || 'chromium'}] ${scenario.pickle.name}`);

  if (this.page) {
    const filePath = await saveScreenshot(
      this.page,
      `${statusLabel}_${this.browserName || 'chromium'}_${scenario.pickle.name}_${Date.now()}`
    );
    if (typeof this.attach === 'function' && fs.existsSync(filePath)) {
      this.attach(fs.readFileSync(filePath), 'image/png');
    }
  }

  if (this.page && this.context) {
    await saveScenarioVideo(
      this.page,
      this.context,
      statusLabel,
      this.browserName || 'chromium',
      scenario.pickle.name
    );
  } else if (this.context) {
    await this.context.close();
  }

  if (this.browser) await this.browser.close();
});
