const BasePage = require('../BaseClass/BasePage');

class AmazonPricePage extends BasePage {
  constructor(page) {
    super(page);

    this.searchInput = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.priceForm = page.locator(
      'form[data-slider-id="p_36/range-slider"]'
    );
    this.minimumPriceInput = page.locator('input[name="low-price"]');
    this.maximumPriceInput = page.locator('input[name="high-price"]');
    this.minimumRange = page.locator(
      'input[aria-label="Minimum price"]'
    );
    this.maximumRange = page.locator(
      'input[aria-label="Maximum price"]'
    );
    this.resultCards = page.locator(
      '[data-component-type="s-search-result"]'
    );
    this.resultPrices = page.locator(
      '[data-component-type="s-search-result"] ' +
        '.a-price:not(.a-text-price) .a-offscreen'
    );
  }
}

module.exports = AmazonPricePage;
