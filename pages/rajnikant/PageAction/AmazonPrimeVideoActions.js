const { BasePage } = require('../BaseClass/BasePage');
const { AmazonPrimeVideoPage } = require('../PageObject/AmazonPrimeVideoPage');

class AmazonPrimeVideoActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async openPrimeVideoPage() {
    await this.openUrl(AmazonPrimeVideoPage.primeVideoUrl);
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(3000);
  }

  async browseMovies() {
    await this.openUrl(AmazonPrimeVideoPage.moviesUrl);
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(3500);
  }

  async search(term) {
    const encodedTerm = encodeURIComponent(term);
    const searchUrl =
      `${AmazonPrimeVideoPage.searchUrl}?phrase=${encodedTerm}`;
    await this.page
      .goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
      .catch(async () => {
        await this.waitMs(3000);
        await this.page
          .goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 })
          .catch(() => {});
      });
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(3500);
  }

  async getSearchResultTitles(limit = 15) {
    await this.waitMs(1000);
    const titles = await this.page
      .locator(AmazonPrimeVideoPage.searchResultTitle)
      .allInnerTexts();
    return titles.map((title) => title.trim()).filter(Boolean).slice(0, limit);
  }

  async openFirstSearchResult() {
    const link = this.page.locator(AmazonPrimeVideoPage.searchResultLink).first();
    await link.waitFor({ state: 'visible', timeout: 15000 });
    await link.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2000);
  }

  async getPageText() {
    return await this.page.locator('body').innerText();
  }

  async getPageTitle() {
    return await this.page.title();
  }
}

module.exports = { AmazonPrimeVideoActions };
