const path = require('path');
const { chromium } = require('playwright');

const authFile = path.resolve(process.cwd(), 'auth.json');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 800 },
  });
  const page = await context.newPage();

  try {
    await page.goto('https://www.amazon.in/', { waitUntil: 'domcontentloaded', timeout: 30000 });

    const signInTrigger = page.locator('#nav-link-accountList');
    if ((await signInTrigger.count()) > 0) {
      await signInTrigger.click();
    }

    console.log('Please complete Amazon.in login in the opened browser window...');

    await page.waitForFunction(
      () => {
        const url = window.location.href;
        if (!url.startsWith('https://www.amazon.in/')) return false;
        if (url.includes('/ap/')) return false;
        const navLine = document.querySelector('#nav-link-accountList-nav-line-1');
        if (!navLine) return false;
        const text = (navLine.textContent || '').trim();
        return text.length > 0 && !/sign in/i.test(text);
      },
      null,
      { timeout: 5 * 60 * 1000, polling: 1000 }
    );

    // Also visit Amazon Pay so sensitive-session cookies are freshly established
    await page.goto('https://www.amazon.in/amazonpay/home?ref_=nav_cs_apay', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForFunction(
      () => {
        const url = window.location.href;
        return url.startsWith('https://www.amazon.in/amazonpay/home') && !url.includes('/ap/');
      },
      null,
      { timeout: 3 * 60 * 1000, polling: 1000 }
    );

    await page.waitForTimeout(2000);
    await context.storageState({ path: authFile });
    console.log(`Saved authenticated session to ${authFile}`);
  } finally {
    await browser.close();
  }
})();
