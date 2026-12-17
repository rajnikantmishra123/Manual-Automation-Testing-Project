const { normalizeText } = require('../../../utils/akshtaUtils');

class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openUrl(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  }

  async click(locator) {
    const element = typeof locator === 'string' ? this.page.locator(locator).first() : locator.first();
    await element.waitFor({ state: 'visible', timeout: 15000 });
    await element.click();
  }

  async typeText(locator, text) {
    const element = typeof locator === 'string' ? this.page.locator(locator).first() : locator.first();
    await element.waitFor({ state: 'visible', timeout: 15000 });
    await element.fill('');
    await element.fill(text);
  }

  async getText(locator) {
    const element = typeof locator === 'string' ? this.page.locator(locator).first() : locator.first();
    await element.waitFor({ state: 'visible', timeout: 15000 });
    return normalizeText(await element.innerText());
  }

  async isVisible(locator, timeout = 5000) {
    const element = typeof locator === 'string' ? this.page.locator(locator).first() : locator.first();
    try {
      await element.waitFor({ state: 'visible', timeout });
      return true;
    } catch {
      return false;
    }
  }

  async isEnabled(locator) {
    const element = typeof locator === 'string' ? this.page.locator(locator).first() : locator.first();
    return await element.isEnabled();
  }

  async waitForSeconds(seconds) {
    await this.page.waitForTimeout(seconds * 1000);
  }
}

module.exports = BasePage;