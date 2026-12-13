const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { SUPPORTED_BROWSERS } = require('../tests/BaseClass/BrowserSession');

const extraArgs = process.argv.slice(2);
const cucumberBin = path.join(process.cwd(), 'node_modules', '.bin', 'cucumber-js');

const summary = [];
let overallExitCode = 0;

for (const browser of SUPPORTED_BROWSERS) {
  console.log(`\n============================================================`);
  console.log(`Running Cucumber BDD Cross-Browser Suite on: ${browser.toUpperCase()}`);
  console.log(`============================================================`);

  const args = [
    '--format',
    'progress',
    '--format',
    `html:reports/cucumber-report-${browser}.html`,
    '--format',
    `json:reports/cucumber-report-${browser}.json`,
    ...extraArgs
  ];

  const result = spawnSync(cucumberBin, args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      BROWSER: browser
    }
  });

  const code = result.status ?? 1;
  summary.push({ browser, status: code === 0 ? 'PASS' : `FAIL (exit ${code})` });
  if (code !== 0) {
    overallExitCode = code;
  }
}

console.log('\n================ Cross-Browser Summary ================');
for (const item of summary) {
  console.log(`- ${item.browser}: ${item.status}`);
}
console.log('=======================================================\n');

process.exit(overallExitCode);
