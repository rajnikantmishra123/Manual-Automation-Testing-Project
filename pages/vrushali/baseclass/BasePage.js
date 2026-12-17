const { expect } = require('@playwright/test');

class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openUrl(url, options = {}) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', ...options });
  }

  async waitForUrl(pattern, timeout = 45000) {
    await this.page.waitForURL(pattern, { waitUntil: 'domcontentloaded', timeout });
  }

  async clickElement(locator, timeout = 15000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    await locator.first().click();
  }

  async fillInput(locator, value, timeout = 15000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    await locator.first().fill(value);
  }

  async typeSequentially(locator, value, delay = 40, timeout = 10000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    await locator.first().click();
    await locator.first().fill('');
    await locator.first().pressSequentially(value, { delay });
  }

  async expectVisibleText(locator, expectedText, timeout = 15000) {
    await expect(locator).toBeVisible({ timeout });
    await expect(locator).toContainText(new RegExp(expectedText, 'i'));
  }

  async expectUrlMatch(pattern, timeout = 30000) {
    await this.waitForUrl(pattern, timeout);
    await expect(this.page).toHaveURL(pattern);
  }

  async waitShort(milliseconds = 1200) {
    await this.page.waitForTimeout(milliseconds);
  }
}

module.exports = BasePage;
