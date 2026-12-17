const { expect, test } = require('@playwright/test');
const {
  AmazonCustomerReviewsActions,
} = require('../pageaction/AmazonCustomerReviewsActions');

test.describe('Amazon Customer Reviews Test Suite', () => {
  let reviews;

  test.beforeEach(async ({ page }) => {
    reviews = new AmazonCustomerReviewsActions(page);
  });

  test('TS_03_TC_01 positive - opens customer reviews for a matching headphone search', async () => {
    await reviews.openReviewsForKeyword('headphones');
    await reviews.assertReviewPageAvailable();
  });

  test('TS_03_TC_02 negative - invalid keyword shows a clear no-results state', async () => {
    await reviews.openSearchResults('zzp99momtcn123');
    await reviews.assertNoSearchResults();
  });

  test('TS_03_TC_03 parameterized - filters customer reviews by 1, 3, and 5 stars', async () => {
    await reviews.openReviewsForKeyword('headphones');

    for (const star of [1, 3, 5]) {
      await reviews.applyStarFilter(star);
      await reviews.assertStarFilter(star);
    }
  });

  test('TS_03_TC_04 data-driven - external keywords return matching search results', async () => {
    const keywordData = ['headphones', 'wireless mouse', 'smartphone'];

    for (const keyword of keywordData) {
      await reviews.openSearchResults(keyword);
      expect(
        await reviews.hasSearchResults(),
        `Amazon should return results for "${keyword}".`
      ).toBe(true);

      const searchUrl = new URL(reviews.page.url());
      expect(searchUrl.searchParams.get('k')).toBe(keyword);
    }
  });

  test('TS_03_TC_05 BDD - sorts customer reviews by most recent', async () => {
    await reviews.openReviewsForKeyword('headphones');
    await reviews.applyMostRecentSort();
    await reviews.assertMostRecentOrder();
  });
});
