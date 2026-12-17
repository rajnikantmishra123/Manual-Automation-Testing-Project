const { BasePage } = require('../BaseClass/BasePage');
const { AmazonMusicPage } = require('../PageObject/AmazonMusicPage');

class AmazonMusicActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async openMusicPage() {
    await this.openUrl(AmazonMusicPage.musicUrl);
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(3000);
  }

  async search(term) {
    const searchUrl =
      `${AmazonMusicPage.searchUrl}/${encodeURIComponent(term)}`;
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

  async browsePodcasts() {
    await this.openUrl(AmazonMusicPage.podcastUrl);
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(3000);
  }

  async getPageText() {
    return await this.page.locator('body').innerText();
  }

  async getPageTitle() {
    return await this.page.title();
  }

  async getSearchResultTitles(limit = 15) {
    await this.waitMs(1000);
    const titles = await this.page
      .locator(AmazonMusicPage.searchResultTitle)
      .allInnerTexts();
    return titles.map((title) => title.trim()).filter(Boolean).slice(0, limit);
  }

  async openFirstSearchResult() {
    const link = this.page.locator(AmazonMusicPage.searchResultLink).first();
    const visible = await link.isVisible().catch(() => false);
    if (!visible) {
      return false;
    }
    await link.click();
    await this.page.waitForLoadState('domcontentloaded');
    await this.waitMs(2000);
    return true;
  }
}

module.exports = { AmazonMusicActions };
