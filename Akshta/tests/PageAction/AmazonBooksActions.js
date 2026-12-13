const { expect } = require('@playwright/test');
const AmazonBooksPage = require('../PageObject/AmazonBooksPage');

class AmazonBooksActions {
  constructor(page) {
    this.page = page;
    this.booksPage = new AmazonBooksPage(page);
    this.cartCountBefore = null;
  }

  async verifyAmazonHomepage() {
    await expect(this.page).toHaveURL(/amazon\.in/);
    await expect(this.page.locator('#twotabsearchtextbox')).toBeVisible({
      timeout: 30000,
    });
  }

  async openKindleEbooks() {
    await this.booksPage.kindleEbooksLink.click();
    await this.page.waitForURL(/amz-books\/store/, {
      timeout: 30000,
    });
  }

  async openBestsellers() {
    await this.booksPage.bestsellersLink.click();
    await this.page.waitForURL(/\/gp\/bestsellers\/(?:\?|$)/, {
      timeout: 30000,
    });
  }

  async selectBooksCategory() {
    await expect(this.booksPage.booksBestsellersLink).toBeVisible({
      timeout: 30000,
    });
    await this.booksPage.booksBestsellersLink.click();
    await this.page.waitForURL(/\/gp\/bestsellers\/books/, {
      timeout: 30000,
    });
  }

  async openNewReleases() {
    await this.booksPage.newReleasesLink.click();
    await this.page.waitForURL(/\/gp\/new-releases\/(?:\?|$)/, {
      timeout: 30000,
    });
  }

  async openBooksCategory() {
    await this.booksPage.booksCategoryLink.click();
    await this.page.waitForURL(/amz-books\/store/, {
      timeout: 30000,
    });
  }

  async searchForBook(searchTerm) {
    await this.booksPage.searchInput.fill(searchTerm);
    await this.booksPage.searchButton.click();
    await this.page.waitForURL(/\/s\?/, {
      timeout: 30000,
    });
  }

  async applyEnglishLanguageFilter() {
    await this.page.goto(
      'https://www.amazon.in/s?k=fiction&rh=p_n_feature_nineteen%3A2530',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );
  }

  async sortPriceLowToHigh() {
    await expect(this.booksPage.sortSelect).toBeVisible({
      timeout: 30000,
    });
    await this.booksPage.sortSelect.selectOption('price-asc-rank');
    await this.page.waitForURL(/s=price-asc-rank/, {
      timeout: 30000,
    });
  }

  async openFirstBookDetail() {
    await expect(this.booksPage.searchResultLinks.first()).toBeVisible({
      timeout: 30000,
    });
    await this.booksPage.searchResultLinks.first().evaluate((link) =>
      link.removeAttribute('target')
    );
    await this.booksPage.searchResultLinks.first().click();
    await this.page.waitForURL(/\/dp\//, {
      timeout: 30000,
    });
  }

  async addBookToCart() {
    this.cartCountBefore = Number(
      await this.booksPage.cartCount.innerText()
    );
    await expect(this.booksPage.addToCartButton).toBeVisible({
      timeout: 30000,
    });
    await this.booksPage.addToCartButton.click();
  }

  async applyKindleUnlimitedFilter() {
    await this.page.goto(
      'https://www.amazon.in/s?k=Kindle+Unlimited&rh=p_n_feature_nineteen_browse-bin%3A4729244031',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );
  }

  async openUnavailableBook() {
    this.cartCountBefore = Number(
      await this.booksPage.cartCount.innerText()
    );
    await this.page.goto(
      'https://www.amazon.in/Currently-unavailable-Anthony-Skarvelakis/dp/1715441648/',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );
    await this.page.waitForURL(/\/dp\//, {
      timeout: 30000,
    });
  }

  async verifyKindleEbooks() {
    await expect(this.page).toHaveURL(/amz-books\/store/);
    await expect(this.booksPage.kindleProductLinks.first()).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyBooksCategory() {
    await expect(this.page).toHaveURL(/amz-books\/store/);
    await expect(this.page).toHaveTitle(/Books/i);
  }

  async verifySearchResults(searchTerm) {
    await expect(this.page).toHaveURL(/\/s\?/);
    await expect(this.booksPage.searchResultCards.first()).toBeVisible({
      timeout: 30000,
    });
    const matchingCard = this.booksPage.searchResultCards.filter({
      hasText: new RegExp(searchTerm, 'i'),
    }).first();
    await expect(matchingCard).toBeVisible({ timeout: 30000 });
  }

  async verifyAuthorSearch(authorName) {
    await this.verifySearchResults(authorName);
  }

  async verifyEnglishLanguageFilter() {
    await expect(this.page).toHaveURL(
      /rh=p_n_feature_nineteen%3A2530/
    );
    await expect(this.booksPage.searchResultCards.first()).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyPriceSort() {
    await expect(this.page).toHaveURL(/s=price-asc-rank/);
    await expect(this.booksPage.searchResultCards.first()).toBeVisible({
      timeout: 30000,
    });
    const cardTexts = await this.booksPage.searchResultCards.allInnerTexts();
    const prices = cardTexts
      .slice(0, 5)
      .map((text) => {
        const match = text.match(/₹([\d,]+)/);
        return match ? Number(match[1].replace(/,/g, '')) : 0;
      })
      .filter((price) => Number.isFinite(price) && price > 0);

    expect(prices.length).toBeGreaterThan(1);
    for (let index = 1; index < prices.length; index++) {
      expect(prices[index]).toBeGreaterThanOrEqual(prices[index - 1]);
    }
  }

  async verifyBookDetail() {
    await expect(this.booksPage.detailTitle).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.detailAuthor).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.detailPrice).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.detailFormat).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.detailRating).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.addToCartButton).toBeVisible({
      timeout: 30000,
    });

    expect((await this.booksPage.detailTitle.innerText()).trim()).not.toBe('');
    expect((await this.booksPage.detailAuthor.innerText()).trim()).not.toBe('');
    expect((await this.booksPage.detailFormat.innerText()).trim()).toMatch(
      /Paperback|Kindle|Hardcover/i
    );
  }

  async verifyCartAdded() {
    await expect(this.booksPage.cartCount).toHaveText(
      String(this.cartCountBefore + 1),
      { timeout: 30000 }
    );
    await expect(this.page.locator('body')).toContainText(/Added to cart/i);
  }

  async verifyKindleUnlimitedFilter() {
    await expect(this.page).toHaveURL(
      /p_n_feature_nineteen_browse-bin%3A4729244031/
    );
    const cardTexts = await this.booksPage.searchResultCards.allInnerTexts();
    expect(cardTexts.length).toBeGreaterThan(0);
    for (const text of cardTexts) {
      expect(text).toMatch(/Kindle Unlimited/i);
    }
  }

  async verifyNoResults() {
    await expect(this.page).toHaveURL(/\/s\?/);
    await expect(this.booksPage.searchInput).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.noResultsMessage).toBeVisible({
      timeout: 30000,
    });
    expect(this.page.isClosed()).toBe(false);
  }

  async verifyUnavailableBook() {
    await expect(this.page).toHaveURL(/\/dp\//);
    await expect(this.booksPage.unavailableMessage).toBeVisible({
      timeout: 30000,
    });
    await expect(this.booksPage.addToCartButton).toHaveCount(0);
    await expect(this.booksPage.cartCount).toHaveText(
      String(this.cartCountBefore),
      { timeout: 30000 }
    );
  }

  async verifyBestsellers() {
    await expect(this.page).toHaveURL(/\/gp\/bestsellers\/books/);
    await expect(this.booksPage.bestsellerCards.first()).toBeVisible({
      timeout: 30000,
    });
    await this._verifyProductInformation(
      this.booksPage.bestsellerProductName,
      this.booksPage.bestsellerPrice,
      this.booksPage.bestsellerRating
    );
  }

  async verifyNewReleases() {
    await expect(this.page).toHaveURL(/\/gp\/new-releases\/(?:\?|$)/);
    await expect(this.booksPage.newReleaseCards.first()).toBeVisible({
      timeout: 30000,
    });
    await this._verifyProductInformation(
      this.booksPage.newReleaseProductName,
      this.booksPage.newReleasePrice,
      this.booksPage.newReleaseRating
    );
  }

  async _verifyProductInformation(name, price, rating) {
    await expect(name).toBeVisible({ timeout: 30000 });
    await expect(price).toBeVisible({ timeout: 30000 });
    await expect(rating).toBeVisible({ timeout: 30000 });

    expect((await name.innerText()).trim()).not.toBe('');
    expect((await price.innerText()).trim()).not.toBe('');
    expect((await rating.getAttribute('aria-label')).trim()).not.toBe('');
  }
}

module.exports = AmazonBooksActions;
