const { spawn } = require('child_process');
const path = require('path');
const {
  resolveBrowserSelection,
} = require('./browser-support');

const supportedBrowsers = ['chromium', 'firefox', 'webkit'];
const rawArgs = process.argv.slice(2);
const browserArg = rawArgs.find((arg) => arg.startsWith('--browser='));
const parallel = rawArgs.includes('--parallel');
const cucumberArgs = rawArgs.filter(
  (arg) => !arg.startsWith('--browser=') && arg !== '--parallel'
);

let browsers;
try {
  const requestedBrowser = browserArg ? browserArg.split('=')[1] : undefined;
  browsers = resolveBrowserSelection(requestedBrowser);
} catch (error) {
  console.error(
    `${error.message}. Use one of: ${supportedBrowsers.join(', ')}, all`
  );
  process.exit(1);
}

if (cucumberArgs.length === 0) {
  cucumberArgs.push('--tags', 'not @skip');
}

const cucumberBin = path.join(
  process.cwd(),
  'node_modules',
  '@cucumber',
  'cucumber',
  'bin',
  'cucumber.js'
);

function runBrowser(browserName) {
  return new Promise((resolve, reject) => {
    console.log(`\n=== Running Cucumber in ${browserName} ===\n`);
    const child = spawn(
      process.execPath,
      [cucumberBin, ...cucumberArgs],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          BROWSER: browserName,
          HEADLESS: process.env.HEADLESS || 'false',
        },
        stdio: 'inherit',
      }
    );

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`${browserName} stopped by ${signal}`));
      } else {
        resolve({ browserName, code });
      }
    });
  });
}

async function main() {
  const summary = [];

  try {
    if (parallel) {
      const results = await Promise.allSettled(browsers.map(runBrowser));
      for (const result of results) {
        if (result.status === 'rejected') {
          console.error(result.reason);
          process.exitCode = 1;
        } else {
          summary.push(result.value);
          if (result.value.code !== 0) {
            process.exitCode = 1;
          }
        }
      }
    } else {
      for (const browserName of browsers) {
        const result = await runBrowser(browserName);
        summary.push(result);
        if (result.code !== 0) {
          process.exitCode = 1;
        }
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }

  console.log('\n=== Cross-Browser Execution Summary ===');
  for (const item of summary) {
    console.log(`- ${item.browserName}: exit code ${item.code}`);
  }
  console.log('Screenshots folder: screenshots/<browser>/');
  console.log('Screen recordings folder: screen-recordings/<browser>/');
}

main();
