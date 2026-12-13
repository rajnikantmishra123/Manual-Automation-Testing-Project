class BaseClass {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {import('@playwright/test').Expect} expect
   */
  constructor(page, expect) {
    this.page = page;
    this.expect = expect;
  }

  /**
   * Generates a randomized pause between minMs and maxMs to mimic natural human pacing.
   */
  async humanPause(minMs = 400, maxMs = 900) {
    const delay = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    await this.page.waitForTimeout(delay);
  }

  /**
   * Launches the target URL and waits for the DOM to settle naturally.
   */
  async launchbrowserandgotourl(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await this.humanPause(800, 1400);
  }

  /**
   * Scrolls into view, hovers briefly, pauses, and clicks like a human user.
   */
  async humanClick(locator) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await locator.scrollIntoViewIfNeeded();
    await locator.hover();
    await this.humanPause(150, 350);
    await locator.click();
    await this.humanPause(300, 700);
  }

  /**
   * Clicks an input and types character-by-character with realistic human keystroke timing.
   */
  async humanType(locator, text, delayMs = 75) {
    await locator.waitFor({ state: 'visible', timeout: 15000 });
    await locator.scrollIntoViewIfNeeded();
    await locator.click();
    await this.humanPause(200, 400);
    await locator.fill('');
    await locator.pressSequentially(text, { delay: delayMs });
    await this.humanPause(500, 900);
  }

  /**
   * Closes the active browser page cleanly.
   */
  async closebrowser() {
    await this.page.close();
  }
}

module.exports = { BaseClass };
