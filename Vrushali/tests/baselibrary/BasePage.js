const { expect } = require('@playwright/test');

class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openUrl(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async waitForUrl(pattern, timeout = 45000) {
    await this.page.waitForURL(pattern, { waitUntil: 'domcontentloaded', timeout });
  }

  async clickElement(locator, timeout = 15000) {
    await locator.waitFor({ state: 'visible', timeout });
    await locator.click();
  }

  async fillInput(locator, value, timeout = 15000) {
    await locator.waitFor({ state: 'visible', timeout });
    await locator.fill(value);
  }

  async typeSequentially(locator, value, delay = 40, timeout = 10000) {
    await locator.waitFor({ state: 'visible', timeout });
    await locator.click();
    await locator.fill('');
    await locator.pressSequentially(value, { delay });
  }

  async expectVisibleText(locator, expectedText, timeout = 15000) {
    await expect(locator).toBeVisible({ timeout });
    await expect(locator).toContainText(new RegExp(expectedText, 'i'));
  }

  async expectUrlMatch(pattern, timeout = 30000) {
    await this.page.waitForURL(pattern, { waitUntil: 'domcontentloaded', timeout });
    await expect(this.page).toHaveURL(pattern);
  }
}

module.exports = { BasePage };
