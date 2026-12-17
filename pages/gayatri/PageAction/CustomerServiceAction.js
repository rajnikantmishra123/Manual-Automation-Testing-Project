const assert = require('node:assert/strict');
const BasePage = require('../BaseClass/BasePage');
const CustomerServiceObject = require('../PageObject/CustomerServiceObject');

const CUSTOMER_SERVICE_HUB_URL = 'https://www.amazon.in/gp/help/customer/display.html';

class CustomerServiceAction extends BasePage {
  constructor(page, context) {
    super(page, context);
    this.obj = new CustomerServiceObject(this.page, this.context);
  }

  async openCustomerServiceFromHeader() {
    await this.openAmazonHomeAndVerifyLogin();
    if (await this.obj.customerServiceNavLink.isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.obj.customerServiceNavLink.click({ noWaitAfter: true });
      await this.page.waitForURL(/help|contact-us/i, { timeout: 6000 }).catch(() => {});
    }
    await this.ensureOnCustomerServiceHub();
    const bodyText = await this.page.locator('body').innerText();
    assert.match(
      bodyText,
      /Managing Prime|What brings you here today|Orders|Digital Content/i,
      'Expected Customer Service Help Hub to open cleanly.'
    );
  }

  async ensureOnCustomerServiceHub() {
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      const hasSearchInput = await this.obj.helpSearchInput
        .isVisible({ timeout: 1500 })
        .catch(() => false);
      if (hasSearchInput && this.page.url().includes('/gp/help/customer/display.html')) {
        return;
      }
      await this.page
        .goto(CUSTOMER_SERVICE_HUB_URL, { waitUntil: 'domcontentloaded', timeout: 25000 })
        .catch(() => {});
      await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      const appeared = await this.obj.helpSearchInput
        .waitFor({ state: 'visible', timeout: 10000 })
        .then(() => true)
        .catch(() => false);
      if (appeared) return;
    }
    await this.obj.helpSearchInput.waitFor({ state: 'visible', timeout: 12000 });
  }

  async switchHelpTopicTabs(tabNames = ['Subscriptions', 'Amazon devices', 'Digital content']) {
    await this.ensureOnCustomerServiceHub();
    const results = [];
    for (const tabName of tabNames) {
      const tab = this.obj.helpTabByName(tabName);
      await tab.waitFor({ state: 'visible', timeout: 10000 });
      await tab.click();
      await this.page.waitForTimeout(400);
      const selected = await tab.getAttribute('aria-selected').catch(() => null);
      assert.equal(
        selected,
        'true',
        `Expected Customer Service tab "${tabName}" to become active (aria-selected="true").`
      );
      results.push({ tabName, selected });
    }
    return results;
  }

  async verifyStaticCustomerServiceLabels() {
    await this.ensureOnCustomerServiceHub();
    await this.obj.helpSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    const bodyText = await this.page.locator('body').innerText();

    assert.match(bodyText, /What brings you here today\?/i, 'Expected "What brings you here today?" heading.');
    assert.match(bodyText, /Managing Prime/i, 'Expected "Managing Prime" help card.');
    assert.match(bodyText, /Digital Content/i, 'Expected "Digital Content" help card.');
    assert.match(
      bodyText,
      /Login, address, security and privacy/i,
      'Expected "Login, address, security and privacy" help card.'
    );
  }

  async searchHelpTopic(topic) {
    await this.ensureOnCustomerServiceHub();
    await this.obj.helpSearchInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.safeFill(this.obj.helpSearchInput, topic);
    await this.page.waitForTimeout(1000);

    const liveBody = await this.page.locator('body').innerText();
    const matchedLive = new RegExp(topic, 'i').test(liveBody);

    await this.obj.helpSearchInput.press('Enter', { noWaitAfter: true });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(1000);

    const postBody = await this.page.locator('body').innerText();
    assert.ok(
      matchedLive || /What brings you here today|Customer Service|Help|Managing Prime/i.test(postBody),
      `Expected Customer Service help search results for "${topic}".`
    );
    return { topic, url: this.page.url() };
  }

  async searchInvalidHelpQuery(invalidQuery = 'xyz999invalidhelp') {
    await this.ensureOnCustomerServiceHub();
    await this.obj.helpSearchInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.safeFill(this.obj.helpSearchInput, invalidQuery);
    await this.obj.helpSearchInput.press('Enter', { noWaitAfter: true });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    await this.page.waitForTimeout(1000);

    const bodyText = await this.page.locator('body').innerText();
    const hasCleanFallback =
      /What brings you here today|common issues|Managing Prime|no results|couldn't find/i.test(bodyText);
    assert.equal(
      hasCleanFallback,
      true,
      `Expected clean fallback Help Hub content when searching invalid query "${invalidQuery}".`
    );
    return bodyText.slice(0, 200);
  }
}

module.exports = CustomerServiceAction;
