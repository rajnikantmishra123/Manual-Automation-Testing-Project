const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const AMAZON_HOME_URL = 'https://www.amazon.in/';
const isChromeBrowser = (name) => /^(chrome|chromium)$/i.test(String(name || 'chrome').trim());

class BasePage {
  constructor(page, context) {
    this.page = page;
    this.context = context;
  }

  async openUrl(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async openAmazonHomeAndVerifyLogin() {
    if (!this.page.url().includes('amazon.in')) {
      await this.page.goto(AMAZON_HOME_URL, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
    } else {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
    }
    const greeting = this.page.locator('#nav-link-accountList-nav-line-1').first();
    let greetingText = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await greeting.waitFor({ state: 'visible', timeout: 15000 });
        greetingText = (await greeting.innerText({ timeout: 10000 })).trim();
        if (greetingText) break;
      } catch {
        if (attempt === 1) throw new Error('Timed out reading Amazon account greeting after login check.');
        await this.page.goto(AMAZON_HOME_URL, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(() => {});
      }
    }
    assert.doesNotMatch(
      greetingText,
      /sign in/i,
      `User is not logged in. Account greeting showed "${greetingText}". Run "npm run login" first.`
    );
  }

  async goToAmazonHome() {
    await this.page.goto(AMAZON_HOME_URL, { waitUntil: 'commit', timeout: 30000 });
    await this.page.locator('#twotabsearchtextbox').first().waitFor({ state: 'visible', timeout: 15000 });
  }

  async captureScreenshot(folderName, fileName, options = {}) {
    const browserName = typeof options === 'string' ? options : options.browserName || 'chrome';
    if (!isChromeBrowser(browserName)) {
      return null;
    }
    const safeFolder = String(folderName || 'playwright').replace(/[^a-z0-9_-]+/gi, '_');
    const safeFile = String(fileName || 'screenshot').replace(/[^a-z0-9_-]+/gi, '_');
    const dir = path.join(process.cwd(), 'reports', 'screenshots', safeFolder);
    fs.mkdirSync(dir, { recursive: true });
    if (options.cleanPattern instanceof RegExp) {
      for (const entry of fs.readdirSync(dir)) {
        if (options.cleanPattern.test(entry)) {
          fs.unlinkSync(path.join(dir, entry));
        }
      }
    }
    const fullPath = path.join(dir, `${safeFile}.png`);
    await this.page
      .screenshot({ path: fullPath, fullPage: false, animations: 'disabled', timeout: 5000 })
      .catch(() => {});
    return fullPath;
  }

  /**
   * Captures the TC screenshot and closes the browser session (recording video)
   * only when running on Chrome; non-Chrome browsers skip both artifacts.
   */
  static async finalizeScenarioTest({ session, action, scenarioFolder, testInfo, testFailed = false }) {
    if (!session) return;
    const tcMatch = String(testInfo?.title || '').match(/TC0([1-5])/i);
    const tcNum = tcMatch ? tcMatch[1] : '1';
    if (session.isChrome) {
      const baseName = `${tcNum}_TC0${tcNum}_chrome`;
      const shotName = testFailed ? `${baseName}_FAILED` : baseName;
      if (action) {
        await action.captureScreenshot(scenarioFolder, shotName, {
          browserName: session.browserName,
          cleanPattern: new RegExp(`^${tcNum}_TC0${tcNum}_chrome(?:_FAILED)?\\.png$`, 'i')
        });
      }
      await session.close({ videoFileName: baseName });
      return;
    }
    await session.close();
  }

  async safeClick(locator, timeout = 20000) {
    await locator.click({ timeout });
  }

  async safeFill(locator, value, timeout = 15000) {
    const str = String(value);
    await locator.waitFor({ state: 'visible', timeout });
    try {
      await locator.fill(str, { timeout });
    } catch {
      await locator.evaluate((el, val) => {
        el.focus();
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, str);
    }
  }

  async firstVisibleText(selectors) {
    for (const selector of selectors) {
      const el = this.page.locator(selector).first();
      if (await el.isVisible().catch(() => false)) {
        const text = (await el.innerText().catch(() => '')).trim();
        if (text) return text;
      }
    }
    return '';
  }

  async clickAndSwitchIfNewTab(locator, timeout = 20000) {
    const pagesBefore = this.context.pages().length;
    const urlBefore = this.page.url();
    await locator.waitFor({ state: 'visible', timeout });
    await locator
      .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' }))
      .catch(() => {});

    const targetAttr = await locator.getAttribute('target').catch(() => null);
    const hrefAttr = await locator.getAttribute('href').catch(() => null);
    const hasNavigableHref = Boolean(
      hrefAttr && !hrefAttr.startsWith('#') && !hrefAttr.startsWith('javascript:')
    );

    const popupPromise = this.context
      .waitForEvent('page', { timeout: targetAttr === '_blank' ? 2000 : 500 })
      .catch(() => null);

    await locator.click({ timeout, noWaitAfter: true });
    let newPage = await popupPromise;
    if (!newPage && targetAttr !== '_blank') {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 2500 }).catch(() => {});
    }

    // Fallback if click was swallowed by an Amazon overlay and didn't open the product tab/page.
    if (!newPage && this.context.pages().length === pagesBefore && this.page.url() === urlBefore && hasNavigableHref) {
      const targetUrl = new URL(hrefAttr, 'https://www.amazon.in').href;
      await this.page.goto(targetUrl, { waitUntil: 'commit', timeout: 15000 });
      return this.page;
    }

    if (newPage) {
      await newPage.waitForLoadState('domcontentloaded', { timeout: 4000 }).catch(() => {});
      this.page = newPage;
      return newPage;
    }

    if (this.context.pages().length > pagesBefore) {
      const latest = this.context.pages()[this.context.pages().length - 1];
      await latest.waitForLoadState('domcontentloaded', { timeout: 4000 }).catch(() => {});
      this.page = latest;
      return latest;
    }

    await this.page.waitForLoadState('domcontentloaded', { timeout: 3000 }).catch(() => {});
    return this.page;
  }
}

module.exports = BasePage;
