/**
 * BasePage: Common reusable Playwright helper methods for all Page Actions.
 */
class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openUrl(url) {
    try {
      await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    } catch (err) {
      if (/Timeout|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|ERR_CONNECTION/i.test(err.message)) {
        await this.page.waitForTimeout(1500);
        await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      } else {
        throw err;
      }
    }
  }

  async clickElement(locator, timeout = 15000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    await locator.first().click();
  }

  async fillText(locator, text, timeout = 15000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    await locator.first().fill(text);
  }

  async getText(locator, timeout = 15000) {
    await locator.first().waitFor({ state: 'visible', timeout });
    return (await locator.first().innerText()).trim();
  }

  async isVisible(locator, timeout = 5000) {
    try {
      await locator.first().waitFor({ state: 'visible', timeout });
      return true;
    } catch {
      return false;
    }
  }

  async waitShort(ms = 1200) {
    await this.page.waitForTimeout(ms);
  }
}

module.exports = BasePage;
