/**
 * AmazonProductVariantsPage: XPath locators for product size and colour variants.
 */
class AmazonProductVariantsPage {
  constructor(page) {
    this.page = page;

    this.homeUrl = 'https://www.amazon.in/';
    this.searchBox = page.locator('xpath=//*[@id="twotabsearchtextbox"]');
    this.searchButton = page.locator('xpath=//*[@id="nav-search-submit-button"]');
    this.searchResults = page.locator(
      'xpath=//*[@id="search"]//a[contains(@href, "/dp/") and .//h2]'
    );
    this.productTitle = page.locator('xpath=//*[@id="productTitle" and self::span]');
    this.sizeOptions = page.locator(
      'xpath=//*[@id="inline-twister-row-size_name"]//li[@data-asin]'
    );
    this.colourOptions = page.locator(
      'xpath=//*[@id="inline-twister-row-color_name"]//li[@data-asin]'
    );
    this.selectedSizeLabel = page.locator(
      'xpath=//*[@id="inline-twister-expanded-dimension-text-size_name"]'
    );
    this.selectedColourLabel = page.locator(
      'xpath=//*[@id="inline-twister-expanded-dimension-text-color_name"]'
    );
    this.productImage = page.locator('xpath=//*[@id="landingImage"]');
    this.addToCartButton = page.locator(
      'xpath=//*[@id="add-to-cart-button" or @name="submit.add-to-cart"]'
    );
    this.buyNowButton = page.locator(
      'xpath=//*[@id="buy-now-button" or @name="submit.buy-now"]'
    );
  }
}

module.exports = AmazonProductVariantsPage;
