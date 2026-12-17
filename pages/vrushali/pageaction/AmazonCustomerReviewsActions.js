const BasePage = require('../baseclass/BasePage');
const {
  AmazonCustomerReviewsPage,
} = require('../pageobject/AmazonCustomerReviewsPage');

class AmazonCustomerReviewsActions extends BasePage {
  constructor(page) {
    super(page);
    this.reviewsPage = new AmazonCustomerReviewsPage(page);
  }

  async assertNotBlocked() {
    if (await this.reviewsPage.humanVerification.isVisible().catch(() => false)) {
      throw new Error(
        'Amazon blocked the test with a human-verification challenge. Complete it and rerun.'
      );
    }
  }

  async openHomePage() {
    await this.openUrl(this.reviewsPage.homeUrl, { waitUntil: 'commit' });
    await this.assertNotBlocked();
    await this.reviewsPage.searchBox.waitFor({ state: 'visible', timeout: 20000 });
  }

  async openSearchResults(keyword) {
    const searchUrl = new URL('https://www.amazon.in/s');
    searchUrl.searchParams.set('k', keyword);
    await this.openUrl(searchUrl.toString(), { waitUntil: 'domcontentloaded' });
    await this.reviewsPage.searchResults.first()
      .or(this.reviewsPage.noResultsMessages.first())
      .waitFor({ state: 'visible', timeout: 30000 });
    await this.assertNotBlocked();
  }

  async hasSearchResults() {
    return (await this.reviewsPage.searchResults.count()) > 0;
  }

  async assertNoSearchResults() {
    const noResultsVisible = await this.reviewsPage.noResultsMessages
      .first().isVisible().catch(() => false);
    if (noResultsVisible) {
      if (await this.hasSearchResults()) {
        throw new Error('Amazon showed search results for a deliberately invalid keyword.');
      }
      return;
    }

    const resultCount = await this.reviewsPage.searchResults.count();
    const searchText = (await this.reviewsPage.searchContainer.innerText()).trim();
    if (resultCount > 0) {
      throw new Error(
        `Amazon returned ${resultCount} products for the invalid keyword. `
        + `Search summary: "${searchText.slice(0, 300)}".`
      );
    }
    if (/no results|did not match|no products found/i.test(searchText)) {
      return;
    }
    throw new Error(
      `Amazon did not show a clear empty search state. `
      + `Search summary: "${searchText.slice(0, 300)}".`
    );
  }

  async openReviewsForKeyword(keyword) {
    await this.openSearchResults(keyword);
    const resultCount = await this.reviewsPage.searchResults.count();

    for (let index = 0; index < resultCount; index += 1) {
      const result = this.reviewsPage.searchResults.nth(index);
      const resultHref = await result.locator('a[href]').first().getAttribute('href');
      const decodedHref = decodeURIComponent(resultHref || '');
      const asinMatch = decodedHref.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      const asin = asinMatch ? asinMatch[1] : null;
      if (!asin || !/^[A-Z0-9]{10}$/i.test(asin)) {
        continue;
      }
      await this.openReviewPage(asin);
      return;
    }

    throw new Error(`No product with customer reviews was found for "${keyword}".`);
  }

  getAsinFromUrl() {
    const match = this.page.url().match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    return match ? match[1] : null;
  }

  async openReviewPage(asin) {
    const reviewUrl = `https://www.amazon.in/product-reviews/${asin}`
      + '?reviewerType=all_reviews';
    await this.openUrl(reviewUrl, { waitUntil: 'commit' });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 });
    await this.assertNotBlocked();
    await this.reviewsPage.reviewPageHeading.waitFor({
      state: 'visible',
      timeout: 30000,
    });
  }

  async assertReviewPageAvailable() {
    await this.reviewsPage.reviewPageHeading.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    await this.reviewsPage.reviewList.waitFor({ state: 'visible', timeout: 15000 });
    const reviewCount = await this.reviewsPage.reviewStars.count();
    const emptyVisible = await this.reviewsPage.emptyReviewState
      .first().isVisible().catch(() => false);
    if (reviewCount === 0 && !emptyVisible) {
      throw new Error('Customer review page did not show reviews or an empty state.');
    }
  }

  async applyStarFilter(star) {
    const url = new URL(this.page.url());
    const starNames = { 1: 'one_star', 3: 'three_star', 5: 'five_star' };
    url.searchParams.set('filterByStar', starNames[star]);
    await this.openUrl(url.toString(), { waitUntil: 'commit' });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 });
    await this.assertNotBlocked();
  }

  async assertStarFilter(star) {
    await this.reviewsPage.reviewStars.first()
      .or(this.reviewsPage.emptyReviewState.first())
      .waitFor({ state: 'visible', timeout: 15000 });
    const reviewCount = await this.reviewsPage.reviewStars.count();
    if (reviewCount === 0) {
      const emptyVisible = await this.reviewsPage.emptyReviewState
        .first().isVisible().catch(() => false);
      if (!emptyVisible) {
        throw new Error(`No ${star}-star reviews or empty state were shown.`);
      }
      return;
    }

    for (let index = 0; index < reviewCount; index += 1) {
      const starRating = this.reviewsPage.reviewStars.nth(index);
      const starText =
        (await starRating.getAttribute('alt'))
        || (await starRating.getAttribute('aria-label'))
        || (await starRating.innerText());
      const match = starText.match(/(\d+(?:\.\d+)?)\s*out of 5/i);
      if (!match || Number(match[1]) !== star) {
        throw new Error(
          `Expected ${star}-star review but found "${starText.trim()}".`
        );
      }
    }
  }

  async applyMostRecentSort() {
    const sortControl = this.reviewsPage.sortSelect.first();
    if (await sortControl.isVisible().catch(() => false)) {
      await sortControl.selectOption('recent');
      const selectedSort = await sortControl.inputValue();
      if (selectedSort !== 'recent') {
        throw new Error(`Amazon did not select most-recent sorting: "${selectedSort}".`);
      }
    }

    const url = new URL(this.page.url());
    url.searchParams.set('sortBy', 'recent');
    await this.openUrl(url.toString(), { waitUntil: 'commit' });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 });
    await this.assertNotBlocked();
  }

  async assertMostRecentOrder() {
    const reviewCount = await this.reviewsPage.reviewStars.count();
    if (reviewCount < 2) {
      throw new Error('At least two reviews are required to verify most-recent order.');
    }

    const reviewText = await this.reviewsPage.reviewList.innerText();
    const dateMatches = [...reviewText.matchAll(/\b(\d{1,2}\s+[A-Z][a-z]+\s+\d{4})\b/gi)];
    if (dateMatches.length < 2) {
      throw new Error('Could not find at least two review dates on the customer review page.');
    }

    const dates = dateMatches.map((dateMatch) => {
      const timestamp = Date.parse(dateMatch[1]);
      if (!Number.isFinite(timestamp)) {
        throw new Error(`Could not parse review date: "${dateMatch[1]}".`);
      }
      return timestamp;
    });

    for (let index = 1; index < dates.length; index += 1) {
      if (dates[index] > dates[index - 1]) {
        throw new Error(
          `Reviews are not sorted by most recent date: `
          + `${new Date(dates[index - 1]).toDateString()} appears before `
          + `${new Date(dates[index]).toDateString()} (URL: ${this.page.url()}).`
        );
      }
    }
  }
}

module.exports = { AmazonCustomerReviewsActions };
