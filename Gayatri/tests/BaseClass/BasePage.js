const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { AMAZON_HOME_URL } = require('./save-session');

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
      await this.page.goto(AMAZON_HOME_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    const greeting = this.page.locator('#nav-link-accountList-nav-line-1').first();
    await greeting.waitFor({ state: 'visible', timeout: 15000 });
    const greetingText = (await greeting.innerText()).trim();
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

  async captureScreenshot(folderName, fileName) {
    const safeFolder = String(folderName || 'playwright').replace(/[^a-z0-9_-]+/gi, '_');
    const safeFile = String(fileName || 'screenshot').replace(/[^a-z0-9_-]+/gi, '_');
    const dir = path.join(process.cwd(), 'reports', 'screenshots', safeFolder);
    fs.mkdirSync(dir, { recursive: true });
    const fullPath = path.join(dir, `${safeFile}.png`);
    await this.page
      .screenshot({ path: fullPath, fullPage: false, animations: 'disabled', timeout: 5000 })
      .catch(() => {});
    return fullPath;
  }

  async safeClick(locator, timeout = 12000) {
    await locator.click({ timeout });
  }

  async safeFill(locator, value, timeout = 12000) {
    await locator.fill(String(value), { timeout });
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
      .waitForEvent('page', { timeout: targetAttr === '_blank' ? 3500 : 800 })
      .catch(() => null);

    await locator.click({ timeout, noWaitAfter: true });
    let newPage = await popupPromise;
    if (!newPage && targetAttr !== '_blank') {
      await this.page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
    }

    // Fallback if click was swallowed by an Amazon overlay and didn't open the product tab/page.
    if (!newPage && this.context.pages().length === pagesBefore && this.page.url() === urlBefore && hasNavigableHref) {
      const targetUrl = new URL(hrefAttr, 'https://www.amazon.in').href;
      await this.page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
      return this.page;
    }

    if (newPage) {
      await newPage.waitForLoadState('domcontentloaded').catch(() => {});
      this.page = newPage;
      return newPage;
    }

    if (this.context.pages().length > pagesBefore) {
      const latest = this.context.pages()[this.context.pages().length - 1];
      await latest.waitForLoadState('domcontentloaded').catch(() => {});
      this.page = latest;
      return latest;
    }

    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    return this.page;
  }
}

module.exports = BasePage;
