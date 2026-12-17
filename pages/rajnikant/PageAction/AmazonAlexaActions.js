const { BasePage } = require('../BaseClass/BasePage');
const { AmazonAlexaPage } = require('../PageObject/AmazonAlexaPage');

class AmazonAlexaActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async openAlexaPage() {
    await this.openUrl(AmazonAlexaPage.alexaUrl);
    if (this.page.url().includes('/ap/signin')) {
      throw new Error(
        'User is NOT signed in! Run "npm run save-auth" first to save your signed-in session in auth-state.json.'
      );
    }
  }

  async getAlexaPageText() {
    return await this.page.locator('body').innerText();
  }

  async search(term) {
    await this.page.goto(
      `${AmazonAlexaPage.searchUrl}?k=${encodeURIComponent(term)}&ref_=nb_sb_noss`,
      { waitUntil: 'domcontentloaded', timeout: 30000 }
    ).catch(() => {});
    await this.waitMs(2500);

    const input = this.page.locator(AmazonAlexaPage.searchInput).first();
    const inputVisible = await input.isVisible().catch(() => false);
    if (inputVisible) {
      await input.fill(term);
      await input.press('Enter').catch(async () => {
        await this.page.locator(AmazonAlexaPage.searchSubmit).first().click({ force: true });
      });
      await this.page.waitForLoadState('domcontentloaded');
      await this.waitMs(2500);
    }
  }

  async getSearchResultTitles(limit = 10) {
    await this.page.waitForTimeout(1000);
    const selectors = [
      AmazonAlexaPage.searchResultTitle,
      '[data-component-type="s-search-result"] h2 span',
      '.s-result-item h2 span',
      '.s-result-item h2'
    ];
    let titles = [];
    for (const selector of selectors) {
      titles = await this.page.locator(selector).allInnerTexts();
      if (titles.length > 0) break;
    }
    return titles.map((title) => title.trim()).filter(Boolean).slice(0, limit);
  }

  async openFirstSearchResult() {
    const link = this.page.locator(
      `${AmazonAlexaPage.searchResultLink}, [data-component-type="s-search-result"] h2 a, .s-result-item h2 a`
    ).first();
    await link.waitFor({ state: 'visible', timeout: 15000 });
    await link.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2000);
  }

  async sortResults(sortLabel) {
    const dropdown = this.page.locator(AmazonAlexaPage.sortDropdown).first();
    const visible = await dropdown.isVisible().catch(() => false);
    if (visible) {
      await dropdown.selectOption({ value: 'price-asc-rank' }).catch(async () => {
        await this.page.goto(
          `${this.page.url()}&s=price-asc-rank`,
          { waitUntil: 'domcontentloaded', timeout: 30000 }
        );
      });
    } else {
      await this.page.goto(
        `${this.page.url()}&s=price-asc-rank`,
        { waitUntil: 'domcontentloaded', timeout: 30000 }
      );
    }
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2500);
  }

  async getPageText() {
    return await this.page.locator('body').innerText();
  }
}

module.exports = { AmazonAlexaActions };
