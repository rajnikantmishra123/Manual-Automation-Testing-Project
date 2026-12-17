const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { SUPPORTED_BROWSERS } = require('../tests/BaseClass/BrowserSession');
const { generateReports, generateAllInOneReport } = require('./generate-reports');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const CUCUMBER_CLI = path.join(
  PROJECT_ROOT,
  'node_modules',
  '@cucumber',
  'cucumber',
  'bin',
  'cucumber.js'
);

function resolveScenarioTag(arg) {
  if (!arg) return '@Scenario1';
  const trimmed = String(arg).trim();
  if (/^[1-5]$/.test(trimmed)) return `@Scenario${trimmed}`;
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

function normalizeCliBrowser(value) {
  const b = String(value || '').trim().toLowerCase();
  if (b === 'msedge') return 'edge';
  return ['chrome', 'firefox', 'edge', 'webkit'].includes(b) ? b : null;
}

function parseCliOptions(argv) {
  let parallel = false;
  let runAll = false;
  let browsersArg = null;
  const filtered = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--parallel') {
      parallel = true;
    } else if (arg === '--all') {
      runAll = true;
    } else if (arg === '--browser' || arg === '--browsers') {
      browsersArg = argv[i + 1] || '';
      i += 1;
    } else if (arg.startsWith('--browser=') || arg.startsWith('--browsers=')) {
      browsersArg = arg.split('=')[1] || '';
    } else {
      filtered.push(arg);
    }
  }

  const browsers = browsersArg
    ? browsersArg
        .split(',')
        .map(normalizeCliBrowser)
        .filter(Boolean)
    : [...SUPPORTED_BROWSERS];
  const targetBrowsers = browsers.length > 0 ? browsers : [...SUPPORTED_BROWSERS];

  const hasExplicitTags = filtered.includes('--tags') || filtered.includes('-t');

  let scenarioTag = null;
  let extraArgs = filtered;

  if (!runAll && !hasExplicitTags) {
    const firstPositional = filtered.find((a) => !a.startsWith('-'));
    scenarioTag = resolveScenarioTag(firstPositional);
    extraArgs = firstPositional ? filtered.filter((a) => a !== firstPositional) : filtered;
  }

  return { parallel, browsers: targetBrowsers, scenarioTag, extraArgs };
}

function runBrowser(browser, { scenarioTag, extraArgs, parallel }) {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const tagArgs = scenarioTag ? ['--tags', scenarioTag] : [];
    const args = [CUCUMBER_CLI, ...tagArgs, ...extraArgs];

    if (!parallel) {
      console.log(`\n------------------------------------------------------------`);
      console.log(`Starting ${browser.toUpperCase()} execution (${scenarioTag || 'all scenarios'})`);
      console.log(`------------------------------------------------------------`);
    }

    const child = spawn(process.execPath, args, {
      cwd: PROJECT_ROOT,
      env: {
        ...process.env,
        BROWSER: browser,
        CUCUMBER_REPORT_SUFFIX: browser,
        SKIP_AUTH_SAVE: parallel ? '1' : '0'
      }
    });

    const prefix = `[${browser.toUpperCase()}]`;
    const logChunk = (stream, chunk) => {
      for (const line of String(chunk).split(/\r?\n/)) {
        if (line.trim()) stream(`${prefix} ${line}`);
      }
    };

    child.stdout.on('data', (chunk) => logChunk(console.log, chunk));
    child.stderr.on('data', (chunk) => logChunk(console.error, chunk));

    child.on('close', (code) => {
      const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
      const jsonReport = path.join(PROJECT_ROOT, 'reports', `cucumber-report-${browser}.json`);
      if (fs.existsSync(jsonReport)) {
        try {
          generateReports(jsonReport, { suffix: browser });
        } catch (err) {
          console.error(`${prefix} Report generation warning: ${err.message}`);
        }
      }
      resolve({ browser, code: code ?? 1, durationSec });
    });
  });
}

async function main() {
  const options = parseCliOptions(process.argv.slice(2));
  const browserListLabel = options.browsers.map((b) => b.toUpperCase()).join(', ');
  const modeLabel =
    options.browsers.length === 1
      ? `SINGLE BROWSER (${browserListLabel})`
      : options.parallel
        ? 'PARALLEL (Simultaneous)'
        : `SEQUENTIAL (${options.browsers.map((b) => b.toUpperCase()).join(' -> ')})`;

  console.log('\n============================================================');
  console.log(`Cross-Browser Execution Mode : ${modeLabel}`);
  console.log(`Target Scenario              : ${options.scenarioTag || 'All Scenarios'}`);
  console.log(`Browsers                     : ${browserListLabel}`);
  console.log('============================================================');

  const results = [];
  if (options.parallel && options.browsers.length > 1) {
    results.push(
      ...(await Promise.all(options.browsers.map((browser) => runBrowser(browser, options))))
    );
  } else {
    for (const browser of options.browsers) {
      results.push(await runBrowser(browser, options));
    }
  }

  let overallExitCode = 0;
  console.log('\n================ Cross-Browser Results ================');
  for (const res of results) {
    const status = res.code === 0 ? 'PASS' : `FAIL (exit ${res.code})`;
    console.log(
      `- ${res.browser.toUpperCase().padEnd(8)} : ${status} (${res.durationSec}s) | Report: reports/custom-report-${res.browser}.html`
    );
    if (res.code !== 0) overallExitCode = res.code;
  }
  console.log('=======================================================\n');

  try {
    generateAllInOneReport();
  } catch (err) {
    console.error(`All-in-one report warning: ${err.message}`);
  }

  process.exit(overallExitCode);
}

main();
