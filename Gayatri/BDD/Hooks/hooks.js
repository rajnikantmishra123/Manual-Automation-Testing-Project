const fs = require('node:fs');
const path = require('node:path');
const { Before, AfterStep, After, Status, setDefaultTimeout } = require('@cucumber/cucumber');
const {
  BrowserSession,
  isChromeBrowser,
  normalizeBrowserName
} = require('../../tests/BaseClass/BrowserSession');

setDefaultTimeout(300000);

const SCENARIO_FOLDER_MAP = {
  '@Scenario1': 'Scenario_1_ProductDetails',
  '@Scenario2': 'Scenario_2_MyProfile',
  '@Scenario3': 'Scenario_3_TodaysDeals',
  '@Scenario4': 'Scenario_4_GiftCards',
  '@Scenario5': 'Scenario_5_CustomerService'
};

function sanitizeName(value) {
  return String(value || 'unnamed')
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80);
}

function resolveScenarioFolder(scenario) {
  const tags = (scenario.pickle?.tags || []).map((t) => t.name);
  for (const tag of tags) {
    if (SCENARIO_FOLDER_MAP[tag]) {
      return SCENARIO_FOLDER_MAP[tag];
    }
  }
  return sanitizeName(scenario.pickle?.name || 'Scenario');
}

function getActivePage(world) {
  if (world.session?.page && !world.session.page.isClosed()) {
    return world.session.page;
  }
  const pages = world.session?.context?.pages?.() || [];
  return pages.find((p) => !p.isClosed()) || null;
}

function cleanScenarioScreenshots(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (entry.toLowerCase().endsWith('.png')) {
      fs.unlinkSync(path.join(dir, entry));
    }
  }
}

Before(async function (scenario) {
  const browserName = normalizeBrowserName(this.parameters?.browser || process.env.BROWSER);
  this.browserName = browserName;
  this.isChrome = isChromeBrowser(browserName);
  this.scenarioFolder = resolveScenarioFolder(scenario);
  this.tcIndex = 0;

  if (this.isChrome) {
    this.screenshotDir = path.join(
      process.cwd(),
      'reports',
      'screenshots',
      this.scenarioFolder
    );
    fs.mkdirSync(this.screenshotDir, { recursive: true });
    cleanScenarioScreenshots(this.screenshotDir);
  } else {
    this.screenshotDir = null;
  }

  this.session = new BrowserSession({
    browserName,
    videoSubDir: this.scenarioFolder,
    recordVideo: this.isChrome
  });
  await this.session.start();
  this.page = this.session.page;
  this.context = this.session.context;
});

AfterStep(async function (step) {
  if (!this.isChrome) return;
  const activePage = getActivePage(this);
  if (!activePage || !this.screenshotDir) return;
  if (step.result?.status === Status.SKIPPED) return;

  const isOutcomeStep = step.pickleStep?.type === 'Outcome';
  const stepFailed = step.result?.status === Status.FAILED;

  // Save 1 Chrome screenshot per Test Case (TC01 to TC05) on each Then/But outcome step, or on failure.
  if (!isOutcomeStep && !stepFailed) {
    return;
  }

  this.tcIndex += 1;
  const tcNum = Math.min(this.tcIndex, 5);
  const statusSuffix = stepFailed ? '_FAILED' : '';
  const screenshotPath = path.join(
    this.screenshotDir,
    `${tcNum}_TC0${tcNum}_${this.browserName}${statusSuffix}.png`
  );

  const buffer = await activePage
    .screenshot({
      path: screenshotPath,
      fullPage: false,
      animations: 'disabled',
      timeout: stepFailed ? 15000 : 5000
    })
    .catch(() => null);
  if (buffer) {
    try {
      await this.attach(buffer, 'image/png');
    } catch {
      // Ignore attach errors
    }
  }
});

After(async function (scenario) {
  const activePage = getActivePage(this);
  try {
    if (
      this.isChrome &&
      scenario.result?.status === Status.FAILED &&
      activePage &&
      this.screenshotDir &&
      this.tcIndex === 0
    ) {
      const screenshotPath = path.join(
        this.screenshotDir,
        `1_TC01_${this.browserName}_FAILED.png`
      );
      const buffer = await activePage
        .screenshot({ path: screenshotPath, fullPage: false, timeout: 10000 })
        .catch(() => null);
      if (buffer) {
        try {
          await this.attach(buffer, 'image/png');
        } catch {
          // Ignore attach errors
        }
      }
    }
  } finally {
    if (this.session) {
      const videoFileName = this.isChrome
        ? `${this.scenarioFolder}_${this.browserName}`
        : undefined;
      const savedVideo = await this.session.close({ videoFileName });
      if (this.isChrome && savedVideo) {
        try {
          await this.attach(`Video saved: ${savedVideo}`, 'text/plain');
        } catch {
          // Ignore attach errors
        }
      }
    }
  }
});
