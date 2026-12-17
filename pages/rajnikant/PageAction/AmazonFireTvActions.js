const { BasePage } = require('../BaseClass/BasePage');
const { AmazonFireTvPage } = require('../PageObject/AmazonFireTvPage');

class AmazonFireTvActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async openFireTvPage() {
    await this.openUrl(AmazonFireTvPage.fireTvUrl);
    if (this.page.url().includes('/ap/signin')) {
      throw new Error(
        'User is NOT signed in! Run "npm run save-auth" first to save your signed-in session in auth-state.json.'
      );
    }
  }

  async search(term) {
    const input = this.page.locator(AmazonFireTvPage.searchInput).first();
    await input.waitFor({ state: 'visible', timeout: 15000 });
    await input.fill(term);
    await input.press('Enter').catch(async () => {
      await this.page.locator(AmazonFireTvPage.searchSubmit).first().click({ force: true });
    });
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2500);
    await this.page.waitForFunction(
      (value) => {
        const searchInput = document.querySelector('#twotabsearchtextbox');
        return (
          searchInput &&
          searchInput.value.trim().toLowerCase() === value.toLowerCase()
        );
      },
      term,
      { timeout: 15000 }
    ).catch(() => {});
    await this.page
      .locator(AmazonFireTvPage.searchResults)
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
  }

  async getSearchResultTitles(limit = 10) {
    await this.waitMs(1000);
    const titles = await this.page
      .locator(AmazonFireTvPage.searchResultTitle)
      .allInnerTexts();
    return titles.map((title) => title.trim()).filter(Boolean).slice(0, limit);
  }

  async openFirstSearchResult() {
    const link = this.page.locator(AmazonFireTvPage.searchResultLink).first();
    await link.waitFor({ state: 'visible', timeout: 15000 });
    await link.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2000);
  }

  async sortResults() {
    const dropdown = this.page.locator(AmazonFireTvPage.sortDropdown).first();
    const visible = await dropdown.isVisible().catch(() => false);
    if (visible) {
      await dropdown.selectOption({ value: 'price-asc-rank' }).catch(async () => {
        await this.applySortByUrl();
      });
    } else {
      await this.applySortByUrl();
    }
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2500);
  }

  async applySortByUrl() {
    const separator = this.page.url().includes('?') ? '&' : '?';
    await this.page.goto(
      `${this.page.url()}${separator}s=price-asc-rank`,
      { waitUntil: 'domcontentloaded', timeout: 30000 }
    );
  }

  async getPageText() {
    return await this.page.locator('body').innerText();
  }

  async getSearchInputValue() {
    return await this.page.locator(AmazonFireTvPage.searchInput).inputValue().catch(() => '');
  }
}

module.exports = { AmazonFireTvActions };
