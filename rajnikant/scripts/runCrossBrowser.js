const { spawnSync } = require('child_process');
const path = require('path');

const requestedBrowser = process.argv[2];
const validBrowsers = ['chromium', 'firefox', 'webkit'];
const browsers = requestedBrowser
  ? [requestedBrowser.toLowerCase()]
  : validBrowsers;

if (browsers.some((browser) => !validBrowsers.includes(browser))) {
  console.error(
    `Invalid browser "${requestedBrowser}". Use chromium, firefox, or webkit.`
  );
  process.exit(1);
}

let failed = false;

for (const browser of browsers) {
  console.log(`\n========================================`);
  console.log(` Running all scenarios in ${browser}`);
  console.log(`========================================\n`);

  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, 'runCucumber.js'), '--config', 'cucumber.js'],
    {
      stdio: 'inherit',
      cwd: path.join(__dirname, '..'),
      env: {
        ...process.env,
        BROWSER: browser,
        HEADLESS: process.env.HEADLESS || 'true'
      }
    }
  );

  if (result.status !== 0) {
    failed = true;
  }
}

process.exitCode = failed ? 1 : 0;
