const BasePage = require('../BaseClass/BasePage.spec');
const AudiblePage = require('../PageObject/AudiblePage.spec');
const { parsePrice } = require('../../util/helpers');

class AudibleActions extends BasePage {
  constructor(page, context) {
    super(page);
    this.context = context;
    this.audiblePage = new AudiblePage(page);
  }

  setActivePage(page) {
    this.page = page;
    this.audiblePage = new AudiblePage(page);
  }

  async openAudiblePage() {
    await this.openUrl('https://www.amazon.in/Audible-Books-and-Originals/b/?ie=UTF8&node=17941593031');
    await this.audiblePage.audibleHeading.waitFor({ state: 'visible', timeout: 30000 });
  }

  async verifyStaticElements() {
    return {
      logoVisible: await this.isVisible(this.audiblePage.amazonLogo, 10000),
      searchVisible: await this.isVisible(this.audiblePage.searchBox, 10000),
      audibleVisible: await this.isVisible(this.audiblePage.audibleHeading, 10000),
      greeting: (await this.audiblePage.accountGreeting.innerText()).trim(),
    };
  }

  async searchAudible(query) {
    await this.fillText(this.audiblePage.searchBox, query);
    await this.audiblePage.searchCategory.selectOption('search-alias=audible');
    await Promise.all([
      this.page.waitForURL(/\/s(?:\/|\?)/i, {
        timeout: 30000,
        waitUntil: 'domcontentloaded',
      }),
      this.audiblePage.searchBox.press('Enter'),
    ]);
    await this.page.waitForFunction(
      () =>
        document.body &&
        (document.querySelector('[data-component-type="s-search-result"]') ||
          /No results for|did not match any products|Try checking your spelling/i.test(document.body.innerText)),
      null,
      { timeout: 30000 }
    );
  }

  async getResultCount() {
    return this.audiblePage.searchResults.count();
  }

  async sortByPriceLowToHigh() {
    await this.audiblePage.sortDropdown.selectOption('price-asc-rank');
    await this.page.waitForLoadState('domcontentloaded');
    await this.audiblePage.searchResults.first().waitFor({ state: 'visible', timeout: 30000 });
  }

  async getFirstTwoPrices() {
    const prices = [];
    const limit = Math.min(await this.audiblePage.searchResults.count(), 8);
    for (let index = 0; index < limit; index++) {
      const text = await this.audiblePage.searchResults
        .nth(index)
        .locator('.a-price .a-offscreen')
        .first()
        .textContent()
        .catch(() => '');
      const price = parsePrice(text);
      if (text.trim()) prices.push(price);
      if (prices.length === 2) break;
    }
    return prices;
  }

  async openFirstProduct() {
    const popupPromise = this.page.waitForEvent('popup');
    await this.audiblePage.firstProductLink.click();
    const productPage = await popupPromise;
    await productPage.waitForLoadState('domcontentloaded');
    this.setActivePage(productPage);
    await this.audiblePage.productTitle.waitFor({ state: 'visible', timeout: 30000 });
    return (await this.audiblePage.productTitle.innerText()).trim();
  }

  async getNoResultsStatus(query) {
    const count = await this.getResultCount();
    const messageVisible = await this.isVisible(this.audiblePage.noResultsMessage, 3000);
    const titles = await this.audiblePage.searchResults.locator('h2').allInnerTexts();
    const matches = titles.filter((title) => title.toLowerCase().includes(query.toLowerCase())).length;
    return { count, matches, messageVisible };
  }
}

module.exports = AudibleActions;
