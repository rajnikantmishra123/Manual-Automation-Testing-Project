/**
 * BasePage holds common reusable Playwright browser methods.
 * PageAction classes extend BasePage so we don't repeat Playwright code.
 */
class BasePage {
  constructor(page) {
    this.page = page;
  }

  async openUrl(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async waitForElement(selector, timeout = 15000) {
    await this.page.waitForSelector(selector, { timeout });
  }

  async clickElement(selector) {
    await this.page.click(selector);
  }

  async fillInput(selector, value) {
    await this.page.fill(selector, value !== undefined && value !== null ? String(value) : '');
  }

  async getInputValue(selector) {
    return (await this.page.inputValue(selector).catch(() => '')).trim();
  }

  async getAllTexts(selector) {
    const texts = await this.page.locator(selector).allInnerTexts();
    return texts.map((t) => t.trim()).filter((t) => t.length > 0);
  }

  async isElementVisible(selector) {
    return await this.page.locator(selector).first().isVisible().catch(() => false);
  }

  async waitMs(ms) {
    await this.page.waitForTimeout(ms);
  }
}

module.exports = { BasePage };
