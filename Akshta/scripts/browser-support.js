const fs = require('node:fs');
const path = require('node:path');

function findLatestPlaywrightExecutable(prefix, candidates) {
  const msPlaywright = path.join(
    process.env.LOCALAPPDATA || '',
    'ms-playwright'
  );
  if (!fs.existsSync(msPlaywright)) {
    return undefined;
  }

  const directories = fs
    .readdirSync(msPlaywright)
    .filter((directory) => directory.startsWith(`${prefix}-`))
    .sort()
    .reverse();

  for (const directory of directories) {
    for (const candidate of candidates) {
      const executable = path.join(
        msPlaywright,
        directory,
        candidate
      );
      if (fs.existsSync(executable)) {
        return executable;
      }
    }
  }
  return undefined;
}

function findFirstExisting(paths) {
  return paths.find((candidate) => fs.existsSync(candidate));
}

function findChromiumExecutable() {
  return findLatestPlaywrightExecutable('chromium', [
    path.join('chrome-win64', 'chrome.exe'),
    path.join('chrome-win', 'chrome.exe'),
  ]);
}

function findFirefoxExecutable() {
  return findLatestPlaywrightExecutable('firefox', [
    path.join('firefox', 'firefox.exe'),
  ]);
}

function findWebkitExecutable() {
  return findLatestPlaywrightExecutable('webkit', [
    'Playwright.exe',
  ]);
}

function findBraveExecutable() {
  return findFirstExisting([
    path.join(
      process.env.ProgramFiles || 'C:\\Program Files',
      'BraveSoftware',
      'Brave-Browser',
      'Application',
      'brave.exe'
    ),
    path.join(
      process.env['ProgramFiles(x86)'] ||
        'C:\\Program Files (x86)',
      'BraveSoftware',
      'Brave-Browser',
      'Application',
      'brave.exe'
    ),
    path.join(
      process.env.LOCALAPPDATA || '',
      'BraveSoftware',
      'Brave-Browser',
      'Application',
      'brave.exe'
    ),
  ]);
}

function findEdgeExecutable() {
  return findFirstExisting([
    path.join(
      process.env['ProgramFiles(x86)'] ||
        'C:\\Program Files (x86)',
      'Microsoft',
      'Edge',
      'Application',
      'msedge.exe'
    ),
    path.join(
      process.env.ProgramFiles || 'C:\\Program Files',
      'Microsoft',
      'Edge',
      'Application',
      'msedge.exe'
    ),
    path.join(
      process.env.LOCALAPPDATA || '',
      'Microsoft',
      'Edge',
      'Application',
      'msedge.exe'
    ),
  ]);
}

function getBrowserExecutable(browserName) {
  const finders = {
    chromium: findChromiumExecutable,
    firefox: findFirefoxExecutable,
    webkit: findWebkitExecutable,
    brave: findBraveExecutable,
    edge: findEdgeExecutable,
  };
  return finders[browserName]?.();
}

function resolveBrowserSelection(requestedBrowser) {
  const available = {
    chromium: Boolean(findChromiumExecutable()),
    firefox: Boolean(findFirefoxExecutable()),
    webkit: Boolean(findWebkitExecutable()),
    brave: Boolean(findBraveExecutable()),
    edge: Boolean(findEdgeExecutable()),
  };

  if (!available.chromium) {
    throw new Error(
      'Chromium is required but no Playwright Chromium executable was found'
    );
  }

  if (requestedBrowser && requestedBrowser !== 'all') {
    if (available[requestedBrowser]) {
      return [requestedBrowser];
    }

    if (requestedBrowser === 'firefox' || requestedBrowser === 'webkit') {
      const fallback = available.brave
        ? 'brave'
        : available.edge
          ? 'edge'
          : undefined;
      if (fallback) {
        return [fallback];
      }
    }

    throw new Error(
      `Browser "${requestedBrowser}" is not available`
    );
  }

  const browsers = ['chromium'];
  if (available.firefox) {
    browsers.push('firefox');
  } else if (available.brave) {
    browsers.push('brave');
  } else if (available.edge) {
    browsers.push('edge');
  } else {
    throw new Error(
      'No fallback browser is available for Firefox'
    );
  }

  if (available.webkit) {
    browsers.push('webkit');
  } else {
    const fallback = available.edge
      ? 'edge'
      : available.brave
        ? 'brave'
        : undefined;
    if (!fallback || browsers.includes(fallback)) {
      throw new Error(
        'No distinct fallback browser is available for WebKit'
      );
    }
    browsers.push(fallback);
  }

  return browsers;
}

module.exports = {
  getBrowserExecutable,
  resolveBrowserSelection,
};
