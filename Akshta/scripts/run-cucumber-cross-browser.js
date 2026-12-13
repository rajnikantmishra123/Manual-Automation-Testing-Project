const { spawn } = require('child_process');
const path = require('path');
const fs = require('node:fs');
const {
  startWholeScreenRecording,
  stopWholeScreenRecording,
} = require('./desktop-recording');
const {
  resolveBrowserSelection,
} = require('./browser-support');

const supportedBrowsers = ['chromium', 'firefox', 'webkit'];
const rawArgs = process.argv.slice(2);
const browserArg = rawArgs.find((arg) =>
  arg.startsWith('--browser=')
);
const cucumberArgs = rawArgs.filter(
  (arg) => !arg.startsWith('--browser=')
);

let browsers;
try {
  const requestedBrowser = browserArg
    ? browserArg.split('=')[1]
    : undefined;
  browsers = resolveBrowserSelection(requestedBrowser);
} catch (error) {
  console.error(
    `${error.message}. ` +
      `Use one of: ${supportedBrowsers.join(', ')}, all`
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
const combinedRoot = path.resolve(
  process.cwd(),
  'test-artifacts',
  'combined'
);
const browserLayoutReadyFile = path.join(
  combinedRoot,
  'window-layout-ready'
);
const combinedRecordingFile = path.join(
  combinedRoot,
  'full-screen-recording.webm'
);
const combinedMode = browsers.length === 3;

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
          ...(combinedMode
            ? {
                COMBINED_RECORDING: 'true',
                SKIP_SCREEN_RECORDING: 'true',
                BROWSER_LAYOUT_READY_FILE:
                  browserLayoutReadyFile,
              }
            : {}),
        },
        stdio: 'inherit',
      }
    );

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`${browserName} stopped by ${signal}`));
      } else {
        resolve(code);
      }
    });
  });
}

function arrangeBrowserWindows() {
  return new Promise((resolve, reject) => {
    const arrangeScript = path.resolve(
      __dirname,
      'arrange-browser-windows.ps1'
    );
    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        arrangeScript,
        '-BrowserNames',
        browsers.join(','),
      ],
      {
        windowsHide: true,
        stdio: 'inherit',
      }
    );

    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (signal) {
        reject(
          new Error(`Window arrangement stopped by ${signal}`)
        );
      } else if (code !== 0) {
        reject(
          new Error(
            `Window arrangement failed with exit code ${code}`
          )
        );
      } else {
        resolve();
      }
    });
  });
}

async function prepareCombinedRecording() {
  fs.mkdirSync(combinedRoot, { recursive: true });
  fs.rmSync(browserLayoutReadyFile, { force: true });
  fs.rmSync(combinedRecordingFile, { force: true });
}

async function arrangeAndReleaseBrowsers() {
  try {
    await arrangeBrowserWindows();
  } catch (error) {
    fs.writeFileSync(browserLayoutReadyFile, 'ready');
    throw error;
  }

  fs.writeFileSync(browserLayoutReadyFile, 'ready');
}

async function main() {
  let combinedRecording;

  try {
    if (combinedMode) {
      await prepareCombinedRecording();
      combinedRecording = startWholeScreenRecording(
        combinedRecordingFile
      );
    }

    const browserRuns = browsers.map(runBrowser);
    const tasks = combinedMode
      ? [arrangeAndReleaseBrowsers(), ...browserRuns]
      : browserRuns;
    const results = await Promise.allSettled(tasks);

    if (combinedMode && results[0].status === 'rejected') {
      console.error(results[0].reason);
      process.exitCode = 1;
    }

    const browserResults = combinedMode
      ? results.slice(1)
      : results;
    for (const result of browserResults) {
      if (result.status === 'rejected') {
        console.error(result.reason);
        process.exitCode = 1;
      } else if (result.value !== 0) {
        process.exitCode = 1;
      }
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (combinedRecording) {
      await stopWholeScreenRecording(combinedRecording);
    }
  }
}

main();
