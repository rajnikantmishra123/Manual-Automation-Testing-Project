const { expect } = require('@playwright/test');
const AmazonBooksPage = require('../PageObject/AmazonBooksPage');
const { normalizeText, extractRupeePrices } = require('../../../utils/akshtaUtils');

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
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
  }

  async openBestsellers() {
    await this.booksPage.bestsellersLink.click();
    await this.page.waitForURL(/\/gp\/bestsellers\/(?:\?|$)/, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
  }

  async selectBooksCategory() {
    await expect(this.booksPage.booksBestsellersLink).toBeVisible({
      timeout: 30000,
    });
    await this.booksPage.booksBestsellersLink.click();
    await this.page.waitForURL(/\/gp\/bestsellers\/books/, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
  }

  async openNewReleases() {
    await this.booksPage.newReleasesLink.click();
    await this.page.waitForURL(/\/gp\/new-releases\/(?:\?|$)/, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
  }

  async openBooksCategory() {
    await this.booksPage.booksCategoryLink.click();
    await this.page.waitForURL(/amz-books\/store/, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
  }

  async searchForBook(searchTerm) {
    await this.booksPage.searchInput.fill(searchTerm);
    await this.booksPage.searchButton.click();
    await this.page.waitForURL(/\/s\?/, {
      waitUntil: 'domcontentloaded',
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
    await expect(this.booksPage.sortDropdownTrigger).toBeVisible({
      timeout: 30000,
    });

    // Wait for AUI dropdown JS hydration by retrying trigger click until option menu opens
    let menuOpened = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      await this.booksPage.sortDropdownTrigger.click();
      menuOpened = await this.booksPage.sortPriceLowToHighOption
        .waitFor({ state: 'visible', timeout: 2500 })
        .then(() => true)
        .catch(() => false);
      if (menuOpened) break;
      await this.page.waitForTimeout(500);
    }

    await expect(this.booksPage.sortPriceLowToHighOption).toBeVisible({
      timeout: 15000,
    });
    await this.booksPage.sortPriceLowToHighOption.click();
    await expect(this.page).toHaveURL(/s=price-asc-rank/, {
      timeout: 30000,
    });
    await this.page
      .locator('.s-result-list-placeholder, .a-spinner-wrapper')
      .first()
      .waitFor({ state: 'hidden', timeout: 15000 })
      .catch(() => {});
    await this.page.waitForTimeout(1500);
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
      waitUntil: 'domcontentloaded',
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
      waitUntil: 'domcontentloaded',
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

    const prices = await this.booksPage.searchResultCards.evaluateAll((cards) => {
      const parseFirstRupee = (text) => {
        const match = String(text || '').match(/₹\s*([\d,]+(?:\.\d+)?)/);
        return match ? Number(match[1].replace(/,/g, '')) : null;
      };

      const extracted = [];
      for (const card of cards) {
        const isSponsored = Boolean(
          card.querySelector('.puis-sponsored-label-text, [aria-label*="Sponsored"]')
        );
        if (isSponsored) continue;

        const primaryPriceEl = card.querySelector('.a-price:not(.a-text-price) .a-offscreen');
        let price = primaryPriceEl ? parseFirstRupee(primaryPriceEl.textContent) : null;

        // Kindle Unlimited listings show ₹0 as primary price alongside "Or ₹X to buy"
        if (price === 0) {
          const buyMatch = (card.innerText || '').match(/or\s*₹\s*([\d,]+(?:\.\d+)?)\s*to buy/i);
          if (buyMatch) {
            price = Number(buyMatch[1].replace(/,/g, ''));
          }
        }

        if (price !== null && Number.isFinite(price) && price >= 0) {
          extracted.push(price);
        }
        if (extracted.length >= 5) break;
      }
      return extracted;
    });

    expect(prices.length).toBeGreaterThan(1);
    expect(prices[0]).toBe(Math.min(...prices));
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

    expect(normalizeText(await this.booksPage.detailTitle.innerText())).not.toBe('');
    expect(normalizeText(await this.booksPage.detailAuthor.innerText())).not.toBe('');
    expect(normalizeText(await this.booksPage.detailFormat.innerText())).toMatch(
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
    await expect(this.booksPage.searchResultCards.first()).toBeVisible({
      timeout: 30000,
    });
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

    expect(normalizeText(await name.innerText())).not.toBe('');
    expect(normalizeText(await price.innerText())).not.toBe('');
    expect(normalizeText(await rating.getAttribute('aria-label'))).not.toBe('');
  }
}

module.exports = AmazonBooksActions;
