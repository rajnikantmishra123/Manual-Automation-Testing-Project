const BasePage = require('../BaseClass/BasePage');

class AmazonBooksPage extends BasePage {
  constructor(page) {
    super(page);

    this.kindleEbooksLink = page
      .locator('a')
      .filter({ hasText: /^Kindle eBooks$/ })
      .first();
    this.bestsellersLink = page
      .locator('a')
      .filter({ hasText: /^Bestsellers$/ })
      .first();
    this.newReleasesLink = page
      .locator('a')
      .filter({ hasText: /^New Releases$/ })
      .first();
    this.booksCategoryLink = page
      .locator('a[href*="/Books/b/"]')
      .filter({ hasText: /^Books$/ })
      .first();
    this.booksBestsellersLink = page
      .locator('a[href*="/gp/bestsellers/books"]')
      .filter({ hasText: /^Books$/ })
      .first();
    this.kindleProductLinks = page.locator(
      'a[href*="/dp/"]'
    );
    this.searchInput = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.searchResultCards = page.locator(
      '[data-component-type="s-search-result"]'
    );
    this.searchResultLinks = page.locator(
      '[data-cy="title-recipe"] a[href*="/dp/"]'
    );
    this.sortSelect = page.locator('select[name="s"]');
    this.sortDropdownTrigger = page
      .locator('span[data-action="a-dropdown-button"]')
      .filter({ hasText: /Sort by/i })
      .first();
    this.sortPriceLowToHighOption = page
      .locator('#s-result-sort-select_1, a.a-dropdown-link:has-text("Price: Low to High")')
      .first();
    this.kindleUnlimitedFilterLink = page.locator(
      'a[href*="p_n_feature_nineteen_browse-bin"]'
    ).filter({ hasText: /Kindle Unlimited/i }).first();
    this.noResultsMessage = page
      .getByText(/No results for your search query|did not match any products/i)
      .first();
    this.unavailableResultCard = page
      .locator('[data-component-type="s-search-result"]')
      .filter({ hasText: /Currently unavailable\. See options/i })
      .first();
    this.unavailableResultLink = this.unavailableResultCard.locator(
      '[data-cy="title-recipe"] a[href*="/dp/"]'
    ).first();
    this.detailTitle = page.locator('#productTitle');
    this.detailAuthor = page.locator('#bylineInfo');
    this.detailPrice = page.locator(
      '#apex_desktop .a-price .a-offscreen, ' +
        '#corePrice_feature_div .a-offscreen, ' +
        '#corePriceDisplay_desktop_feature_div .a-offscreen'
    ).filter({ hasText: /₹/ }).first();
    this.detailFormat = page
      .locator('#tmmSwatches .a-button-text')
      .filter({ hasText: /Paperback|Kindle Edition|Hardcover/i })
      .first();
    this.detailRating = page.locator('#acrPopover').first();
    this.addToCartButton = page.locator('#add-to-cart-button');
    this.cartCount = page.locator('#nav-cart-count');
    this.unavailableMessage = page
      .getByText(/Currently unavailable/i)
      .first();
    this.bestsellerCards = page.locator(
      '.zg-grid-general-faceout'
    );
    this.bestsellerProductName = page
      .locator('.zg-grid-general-faceout a[role="link"] div')
      .first();
    this.bestsellerPrice = page
      .locator('.zg-grid-general-faceout [class*="price"]')
      .filter({ hasText: /₹/ })
      .first();
    this.bestsellerRating = page
      .locator(
        '.zg-grid-general-faceout a[aria-label*="out of 5 stars"]'
      )
      .first();
    this.newReleaseCards = page.locator('[data-asin]');
    this.newReleaseProductName = page
      .locator('[data-asin] a[role="link"] div')
      .first();
    this.newReleasePrice = page
      .locator('[data-asin] [class*="price"]')
      .filter({ hasText: /₹/ })
      .first();
    this.newReleaseRating = page
      .locator('[data-asin] a[aria-label*="out of 5 stars"]')
      .first();
  }
}

module.exports = AmazonBooksPage;
