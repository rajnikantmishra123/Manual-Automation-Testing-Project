const { spawn } = require('node:child_process');
const path = require('node:path');

const root = __dirname;
const suites = {
  all: {},
  handloom: { tags: '@Handloom' },
  clearance: { tags: '@Clearance' },
  amazon: { tags: '@Handloom or @Clearance' },
  audible: {
    config: 'Audible/cucumber.js',
    worldParameters: { recordVideo: true },
  },
};

async function main() {
  const suiteName = process.argv[2];
  const browserArgument = process.argv[3] || 'all';
  const headless = !process.argv.includes('--headed');
  const suite = suites[suiteName];
  if (!suite) {
    throw new Error(`Unknown suite "${suiteName}". Use all, handloom, clearance, amazon, or audible.`);
  }

  const supportedBrowsers = ['chromium', 'firefox', 'webkit'];
  const browsers = browserArgument === 'all' ? supportedBrowsers : [browserArgument];
  if (browsers.some((browser) => !supportedBrowsers.includes(browser))) {
    throw new Error(`Unknown browser "${browserArgument}". Use chromium, firefox, webkit, or all.`);
  }
  const cucumberCli = path.join(root, 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber-js');

  const results = await Promise.all(
    browsers.map((browser) => runBrowser(cucumberCli, suite, browser, headless))
  );
  if (results.some((code) => code !== 0)) process.exitCode = 1;
}

function runBrowser(cucumberCli, suite, browser, headless) {
  return new Promise((resolve) => {
    const parameters = JSON.stringify({
      headless,
      browser,
      ...(suite.worldParameters || {}),
    });
    const args = [];
    if (suite.config) args.push('--config', suite.config);
    if (suite.tags) args.push('--tags', suite.tags);
    args.push('--world-parameters', parameters);

    const child = spawn(
      process.execPath,
      [cucumberCli, ...args],
      {
        cwd: root,
        env: {
          ...process.env,
          CUCUMBER_REPORT_SUFFIX: browser,
        },
      }
    );

    child.stdout.on('data', (data) => process.stdout.write(`[${browser}] ${data}`));
    child.stderr.on('data', (data) => process.stderr.write(`[${browser}] ${data}`));
    child.on('error', (error) => {
      console.error(`[${browser}] Could not start tests: ${error.message}`);
      resolve(1);
    });
    child.on('close', (code) => resolve(code === 0 ? 0 : (code || 1)));
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
