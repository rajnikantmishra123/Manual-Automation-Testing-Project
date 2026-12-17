const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright');
const {
  AUTH_DIR,
  AUTH_FILE,
  AMAZON_HOME_URL,
  isSignedIn,
  loginAndSaveSession
} = require('./save-session');

const DEFAULT_VIDEO_DIR = path.join(process.cwd(), 'reports', 'videos');
const SUPPORTED_BROWSERS = ['chrome', 'firefox', 'edge'];

function isChromeBrowser(name) {
  return normalizeBrowserName(name) === 'chrome';
}

function sanitizeSegment(value, fallback = 'default') {
  return String(value || fallback)
    .replace(/[^a-z0-9_-]+/gi, '_')
    .replace(/^_+|_+$/g, '') || fallback;
}

function normalizeBrowserName(name) {
  const raw = String(name || process.env.BROWSER || 'chrome').trim().toLowerCase();
  if (raw === 'edge') return 'msedge';
  if (['chrome', 'chromium', 'firefox', 'webkit', 'msedge'].includes(raw)) {
    return raw;
  }
  return 'chrome';
}

async function launchBrowserByName(browserName) {
  if (browserName === 'firefox') {
    return firefox.launch({ headless: false });
  }
  if (browserName === 'webkit') {
    return webkit.launch({ headless: false });
  }
  if (browserName === 'msedge') {
    return chromium.launch({
      channel: 'msedge',
      headless: false,
      args: ['--start-maximized']
    });
  }
  if (browserName === 'chrome') {
    try {
      return await chromium.launch({
        channel: 'chrome',
        headless: false,
        args: ['--start-maximized']
      });
    } catch {
      return chromium.launch({
        headless: false,
        args: ['--start-maximized']
      });
    }
  }
  return chromium.launch({
    headless: false,
    args: ['--start-maximized']
  });
}

/**
 * Manages the Playwright browser lifecycle across Chrome, Firefox, and WebKit,
 * persists Amazon.in login state via auth/amazon-session.json, and records videos.
 */
class BrowserSession {
  constructor(options = {}) {
    this.browserName = normalizeBrowserName(options.browserName);
    this.isChrome = isChromeBrowser(this.browserName);
    const baseVideoDir = options.videoDir || DEFAULT_VIDEO_DIR;
    this.videoDir = options.videoSubDir
      ? path.join(baseVideoDir, sanitizeSegment(options.videoSubDir, 'scenario'))
      : baseVideoDir;
    this.recordVideo = this.isChrome && options.recordVideo !== false;
    this.savedVideoPath = null;
  }

  async start() {
    const hasSavedSession = fs.existsSync(AUTH_FILE);
    const isChromiumEngine = ['chrome', 'chromium', 'msedge'].includes(this.browserName);

    if (this.recordVideo) {
      fs.mkdirSync(this.videoDir, { recursive: true });
    }

    this.browser = await launchBrowserByName(this.browserName);

    this.context = await this.browser.newContext({
      viewport: isChromiumEngine ? null : { width: 1366, height: 768 },
      ...(this.recordVideo
        ? { recordVideo: { dir: this.videoDir, size: { width: 960, height: 540 } } }
        : {}),
      ...(hasSavedSession ? { storageState: AUTH_FILE } : {})
    });

    // Block heavy third-party ad/telemetry domains so Amazon pages load much faster.
    await this.context.route(
      /(doubleclick\.net|googlesyndication\.com|amazon-adsystem\.com|fls-eu\.amazon|unagi\.amazon)/i,
      (route) => route.abort()
    );

    this.page = await this.context.newPage();

    // If no saved session exists yet, or saved cookies expired, prompt interactive login once and save it.
    if (!hasSavedSession) {
      await loginAndSaveSession({
        existingContext: this.context,
        existingPage: this.page
      });
    } else {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          await this.page.goto(AMAZON_HOME_URL, {
            waitUntil: 'commit',
            timeout: 30000
          });
          await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
          break;
        } catch (err) {
          if (attempt === 1) throw err;
          await this.page.waitForTimeout(1500);
        }
      }
      await this.page
        .locator('#nav-link-accountList-nav-line-1, #ap_email, #ap_password')
        .first()
        .waitFor({ state: 'visible', timeout: 20000 })
        .catch(() => {});
      if (!(await isSignedIn(this.page)) && !/\/ap\/(signin|cvf|mfa)/i.test(this.page.url())) {
        await this.page.goto(AMAZON_HOME_URL, { waitUntil: 'commit', timeout: 30000 }).catch(() => {});
        await this.page
          .locator('#nav-link-accountList-nav-line-1, #ap_email, #ap_password')
          .first()
          .waitFor({ state: 'visible', timeout: 15000 })
          .catch(() => {});
      }
      if (!(await isSignedIn(this.page))) {
        console.log('Saved session expired or signed out. Opening Amazon login to re-save session...');
        await loginAndSaveSession({
          existingContext: this.context,
          existingPage: this.page
        });
      }
    }
  }

  async saveCurrentState() {
    if (process.env.SKIP_AUTH_SAVE === '1') return;
    if (this.context && this.page && (await isSignedIn(this.page))) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
      const tmpPath = path.join(AUTH_DIR, `amazon-session.${process.pid}.${Date.now()}.tmp`);
      await this.context.storageState({ path: tmpPath });
      fs.renameSync(tmpPath, AUTH_FILE);
    }
  }

  async close({ videoFileName } = {}) {
    const allVideoObjs = [];
    try {
      await this.saveCurrentState();
    } catch {
      // Ignore state refresh errors during teardown
    }

    try {
      const pages = this.context ? this.context.pages() : [];
      for (const p of pages) {
        if (typeof p.video === 'function') {
          const v = p.video();
          if (v) allVideoObjs.push({ page: p, video: v });
        }
      }
    } catch {
      // Ignore video lookup errors
    }

    try {
      if (this.context) {
        await this.context.close();
      }
    } catch {
      // Ignore context close errors
    }

    if (allVideoObjs.length > 0) {
      const primaryEntry =
        allVideoObjs.find((entry) => entry.page === this.page) ||
        allVideoObjs[allVideoObjs.length - 1];

      for (const entry of allVideoObjs) {
        const rawPath = await entry.video.path();
        if (!rawPath || !fs.existsSync(rawPath)) continue;

        if (entry === primaryEntry) {
          if (videoFileName) {
            fs.mkdirSync(this.videoDir, { recursive: true });
            const safeBase = sanitizeSegment(videoFileName, 'video');
            const targetPath = path.join(this.videoDir, `${safeBase}.webm`);
            if (rawPath !== targetPath) {
              fs.copyFileSync(rawPath, targetPath);
              fs.unlinkSync(rawPath);
            }
            this.savedVideoPath = targetPath;
          } else {
            this.savedVideoPath = rawPath;
          }
        } else {
          fs.unlinkSync(rawPath);
        }
      }
    }

    if (this.browser) {
      await this.browser.close().catch(() => {});
    }

    return this.savedVideoPath;
  }
}

module.exports = {
  BrowserSession,
  DEFAULT_VIDEO_DIR,
  SUPPORTED_BROWSERS,
  isChromeBrowser,
  normalizeBrowserName
};
