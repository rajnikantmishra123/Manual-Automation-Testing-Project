const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const AUTH_DIR = path.join(__dirname, '..', '..', 'auth');
const AUTH_FILE = path.join(AUTH_DIR, 'amazon-session.json');
const AMAZON_HOME_URL = 'https://www.amazon.in';

/**
 * Checks whether the current Amazon.in page is signed in by inspecting
 * the account greeting in the top navigation bar.
 */
async function isSignedIn(page) {
  try {
    const url = page.url();
    if (/\/ap\/(signin|cvf|mfa|forgotpassword)/i.test(url)) {
      return false;
    }
    const greeting = page.locator('#nav-link-accountList-nav-line-1').first();
    if (!(await greeting.isVisible({ timeout: 8000 }).catch(() => false))) {
      return false;
    }
    const text = (await greeting.innerText()).trim();
    return Boolean(text) && !/sign in/i.test(text);
  } catch {
    return false;
  }
}

/**
 * Opens Amazon.in sign-in if not already authenticated, waits for the user
 * to enter their Gmail/mobile and password in the browser, and saves the
 * Playwright storageState to auth/amazon-session.json automatically.
 */
async function loginAndSaveSession({
  browserTimeoutMs = 240000,
  existingContext = null,
  existingPage = null
} = {}) {
  const ownsBrowser = !existingContext;
  const browser = ownsBrowser
    ? await chromium.launch({ headless: false, args: ['--start-maximized'] })
    : null;
  const context =
    existingContext || (await browser.newContext({ viewport: null }));
  const page = existingPage || (await context.newPage());

  try {
    await page.goto(AMAZON_HOME_URL, { waitUntil: 'commit', timeout: 30000 });
    await page
      .locator('#nav-link-accountList-nav-line-1, #ap_email')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});

    if (!(await isSignedIn(page))) {
      const signInTrigger = page.locator('#nav-link-accountList').first();
      if (await signInTrigger.isVisible({ timeout: 3000 }).catch(() => false)) {
        await signInTrigger.click().catch(() => {});
      }

      console.log('\n============================================================');
      console.log('Browser opened! Please enter your Gmail/mobile & password on Amazon.in.');
      console.log('Once login completes, your session will be saved automatically.');
      console.log('============================================================\n');

      const deadline = Date.now() + browserTimeoutMs;
      let loggedIn = false;
      while (Date.now() < deadline) {
        if (await isSignedIn(page)) {
          loggedIn = true;
          break;
        }
        await page.waitForTimeout(1000);
      }

      if (!loggedIn) {
        throw new Error(
          'Timed out waiting for Amazon.in login. Please run "npm run login" and complete sign-in.'
        );
      }
      await page.waitForTimeout(1500);
    }

    // When invoked standalone via `npm run login`, also visit /slc/hub so step-up password prompts are refreshed.
    if (ownsBrowser) {
      await page.goto('https://www.amazon.in/slc/hub', { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      if (/\/ap\/(signin|cvf|mfa)/i.test(page.url())) {
        console.log('\n============================================================');
        console.log('Amazon requested password confirmation for Your Profile (/slc/hub).');
        console.log('Please enter your password in the browser window to refresh session.');
        console.log('============================================================\n');
        const deadline = Date.now() + browserTimeoutMs;
        while (Date.now() < deadline) {
          if (!/\/ap\/(signin|cvf|mfa)/i.test(page.url()) && page.url().includes('/slc/hub')) {
            break;
          }
          await page.waitForTimeout(1000);
        }
        await page.waitForTimeout(1500);
      }
    }

    fs.mkdirSync(AUTH_DIR, { recursive: true });
    await context.storageState({ path: AUTH_FILE });
    const accountName = await page
      .locator('#nav-link-accountList-nav-line-1')
      .first()
      .innerText()
      .catch(() => 'Amazon User');
    console.log(
      `Session saved to auth/amazon-session.json (${accountName.trim()}). Next runs will stay signed in.`
    );
    return { page, context };
  } finally {
    if (ownsBrowser && browser) {
      await browser.close();
    }
  }
}

if (require.main === module) {
  loginAndSaveSession().catch((error) => {
    console.error('Failed to save Amazon login session:', error.message);
    process.exitCode = 1;
  });
}

module.exports = {
  AUTH_DIR,
  AUTH_FILE,
  AMAZON_HOME_URL,
  isSignedIn,
  loginAndSaveSession
};
