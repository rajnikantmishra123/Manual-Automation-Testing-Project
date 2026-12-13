const fs = require('node:fs');
const path = require('node:path');
const { Before, AfterStep, After, Status, setDefaultTimeout } = require('@cucumber/cucumber');
const { BrowserSession, normalizeBrowserName } = require('../../tests/BaseClass/BrowserSession');

setDefaultTimeout(300000);

const SCENARIO_FOLDER_MAP = {
  '@Scenario1': 'Scenario_1_ProductDetails',
  '@Scenario2': 'Scenario_2_ProductSearchFilter',
  '@Scenario3': 'Scenario_3_ShoppingCart',
  '@Scenario4': 'Scenario_4_OrdersAndAccount',
  '@Scenario5': 'Scenario_5_CheckoutPayment'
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

Before(async function (scenario) {
  const browserName = normalizeBrowserName(this.parameters?.browser || process.env.BROWSER);
  this.browserName = browserName;
  this.scenarioFolder = resolveScenarioFolder(scenario);
  this.scenarioSafeName = sanitizeName(scenario.pickle?.name);
  this.runTimestamp = new Date().toISOString().replace(/[:.]/g, '-');
  this.tcIndex = 0;

  this.screenshotDir = path.join(
    process.cwd(),
    'reports',
    'screenshots',
    this.scenarioFolder
  );
  fs.mkdirSync(this.screenshotDir, { recursive: true });

  this.session = new BrowserSession({ browserName });
  await this.session.start();
  this.page = this.session.page;
  this.context = this.session.context;
});

AfterStep(async function (step) {
  const activePage = getActivePage(this);
  if (!activePage || !this.screenshotDir) return;

  const isOutcomeStep = step.pickleStep?.type === 'Outcome';
  const stepFailed = step.result?.status === Status.FAILED;

  // Save 1 screenshot per Test Case (TC01 to TC05) on each Then/But outcome step, or on failure.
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
    .screenshot({ path: screenshotPath, fullPage: false, animations: 'disabled', timeout: 5000 })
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
    if (scenario.result?.status === Status.FAILED && activePage && this.screenshotDir && this.tcIndex === 0) {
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
      const videoFileName = `${this.scenarioFolder}_${this.browserName}_${this.runTimestamp}`;
      const savedVideo = await this.session.close({ videoFileName });
      if (savedVideo) {
        try {
          await this.attach(`Video saved: ${savedVideo}`, 'text/plain');
        } catch {
          // Ignore attach errors
        }
      }
    }
  }
});
