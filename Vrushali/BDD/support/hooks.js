const { After, AfterAll, AfterStep, Before, BeforeAll, setDefaultTimeout } = require('@cucumber/cucumber');
const fs = require('fs');
const path = require('path');
const { chromium, firefox } = require('playwright');

setDefaultTimeout(60 * 1000);

const authFile = path.resolve(process.cwd(), 'auth.json');
const browserName = process.env.CUCUMBER_BROWSER || 'chrome';
const captureArtifacts = process.env.CUCUMBER_CAPTURE_ARTIFACTS !== 'false';
const browserConfig = {
  chrome: { type: chromium, launchOptions: { channel: 'chrome' } },
  firefox: { type: firefox, launchOptions: {} },
  edge: { type: chromium, launchOptions: { channel: 'msedge' } },
}[browserName];
if (!browserConfig) {
  throw new Error(`Unsupported CUCUMBER_BROWSER value: ${browserName}`);
}

const videoDir = path.resolve(process.cwd(), 'reports/cucumber-videos', browserName);
const screenshotDir = path.resolve(process.cwd(), 'reports/cucumber-screenshots', browserName);
let browser;

function sanitizeFileName(value) {
  return String(value)
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'scenario';
}

async function saveScreenshot(world, label) {
  if (!world.page) {
    return;
  }

  try {
    fs.mkdirSync(screenshotDir, { recursive: true });
    const screenshot = await world.page.screenshot({
      fullPage: false,
      timeout: 10000,
      animations: 'disabled',
    });
    const screenshotName = `${sanitizeFileName(world.scenarioName)}-${label}.png`;
    const screenshotPath = path.join(screenshotDir, screenshotName);
    await fs.promises.writeFile(screenshotPath, screenshot);
    await world.attach(screenshot, { mediaType: 'image/png', fileName: screenshotName });
    return screenshotPath;
  } catch (error) {
    console.error(`Screenshot could not be captured: ${error.message}`);
  }
}

BeforeAll(async function () {
  if (captureArtifacts) {
    fs.mkdirSync(videoDir, { recursive: true });
  }
  browser = await browserConfig.type.launch({
    headless: false,
    ...browserConfig.launchOptions,
  });
});

Before(async function ({ pickle }) {
  this.browser = browser;
  this.scenarioName = pickle?.name || 'Amazon Pay scenario';
  this.stepNumber = 0;
  fs.mkdirSync(screenshotDir, { recursive: true });
  const contextOptions = {
    viewport: { width: 1366, height: 800 },
    ...(captureArtifacts ? { recordVideo: { dir: videoDir } } : {}),
    ...(fs.existsSync(authFile) ? { storageState: authFile } : {}),
  };
  this.context = await browser.newContext(contextOptions);
  this.page = await this.context.newPage();
});

AfterStep(async function () {
  this.stepNumber = (this.stepNumber || 0) + 1;
  if (captureArtifacts) {
    await saveScreenshot(this, `step-${String(this.stepNumber).padStart(2, '0')}`);
  }
});

After(async function ({ result }) {
  const video = this.page?.video();
  if (captureArtifacts) {
    await saveScreenshot(this, result?.status === 'FAILED' ? 'failed' : 'passed');
  }

  await this.page?.close();
  await this.context?.close();
  if (video) {
    try {
      const temporaryVideoPath = await video.path();
      fs.mkdirSync(videoDir, { recursive: true });
      const videoName = `${sanitizeFileName(this.scenarioName)}-${result?.status?.toLowerCase() || 'complete'}.webm`;
      const videoPath = path.join(videoDir, videoName);
      await fs.promises.copyFile(temporaryVideoPath, videoPath);
      const videoBuffer = await fs.promises.readFile(videoPath);
      await this.attach(videoBuffer, { mediaType: 'video/webm', fileName: videoName });
    } catch (error) {
      console.error(`Video could not be saved: ${error.message}`);
    }
  }
});

AfterAll(async function () {
  await browser?.close();
});
