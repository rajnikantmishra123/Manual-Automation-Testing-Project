const assert = require('node:assert/strict');
const BasePage = require('../BaseClass/BasePage');
const TodaysDealsObject = require('../PageObject/TodaysDealsObject');

const DEALS_URL = 'https://www.amazon.in/deals';

class TodaysDealsAction extends BasePage {
  constructor(page, context) {
    super(page, context);
    this.obj = new TodaysDealsObject(this.page, this.context);
  }

  async openTodaysDealsPage() {
    await this.openAmazonHomeAndVerifyLogin();
    if (await this.obj.todaysDealsNavLink.isVisible({ timeout: 4000 }).catch(() => false)) {
      await this.obj.todaysDealsNavLink.click({ noWaitAfter: true });
      await this.page.waitForURL(/\/deals/i, { timeout: 10000 }).catch(() => {});
    } else {
      await this.page.goto(DEALS_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    if (!/\/deals/i.test(this.page.url())) {
      await this.page.goto(DEALS_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    await this.obj.dealProductCards.first().waitFor({ state: 'visible', timeout: 20000 });
    const count = await this.obj.dealProductCards.count();
    assert.ok(count > 0, 'Expected deal product cards on Today\'s Deals page.');
    return count;
  }

  async selectDealCategory(categoryName, testId = '') {
    if (!/\/deals/i.test(this.page.url())) {
      await this.page.goto(DEALS_URL, { waitUntil: 'commit', timeout: 30000 });
      await this.obj.dealProductCards.first().waitFor({ state: 'visible', timeout: 20000 });
    }

    const bubble = testId
      ? this.obj.filterBubbleByTestId(testId)
      : this.obj.filterBubbleByName(categoryName);
    await bubble.waitFor({ state: 'visible', timeout: 12000 });
    await bubble.click({ noWaitAfter: true });
    await this.page.waitForTimeout(1000);

    await this.obj.dealProductCards
      .first()
      .or(this.obj.noDealsMatchMessage)
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});

    const pressed = await bubble.getAttribute('aria-pressed').catch(() => null);
    const cardCount = await this.obj.dealProductCards.count();
    assert.ok(
      pressed === 'true' || cardCount > 0,
      `Expected deal category "${categoryName}" to activate and show deal cards.`
    );
    return { category: categoryName, pressed, cardCount };
  }

  async switchBetweenDealFilters(filters = ['Lightning Deals', 'Mobiles']) {
    const results = [];
    for (const label of filters) {
      results.push(await this.selectDealCategory(label));
    }
    return results;
  }

  async verifyStaticDealsHeadings() {
    if (!/\/deals/i.test(this.page.url())) {
      await this.page.goto(DEALS_URL, { waitUntil: 'commit', timeout: 30000 });
      await this.obj.dealProductCards.first().waitFor({ state: 'visible', timeout: 20000 });
    }
    const bodyText = await this.page.locator('body').innerText();
    assert.match(
      bodyText,
      /Today's Big Deals|Today's Deals/i,
      'Expected static "Today\'s Big Deals" / "Today\'s Deals" heading.'
    );
    assert.match(bodyText, /Discount grid|For you|Trending/i, 'Expected Deals grid and filter labels.');
  }

  async searchInvalidDealKeyword(invalidKeyword = 'xyz999invaliddeal') {
    await this.safeFill(this.obj.searchInput, invalidKeyword);
    const prevUrl = this.page.url();
    await this.obj.searchInput.press('Enter', { noWaitAfter: true });
    await this.page
      .waitForFunction((old) => window.location.href !== old, prevUrl, { timeout: 15000 })
      .catch(() => {});
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});

    const noResultsVisible = await this.obj.noResultsHeading
      .waitFor({ state: 'visible', timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    const bodyText = await this.page.locator('#search, main, body').first().innerText();
    assert.equal(
      noResultsVisible || /no results/i.test(bodyText),
      true,
      `Expected "No results" message for invalid deal search "${invalidKeyword}".`
    );
    return 'No results';
  }
}

module.exports = TodaysDealsAction;
