const BasePage = require('../BaseClass/BasePage');

class AmazonProductPage extends BasePage {
  constructor(page) {
    super(page);

    this.searchInput = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.searchResultLinks = page.locator(
      '[data-cy="title-recipe"] a[href*="/dp/"]'
    );
    this.productTitle = page.locator('span#productTitle');
    this.productImage = page.locator(
      '#landingImage, #imgTagWrapperId img, #main-image-container img'
    );
    this.productPrice = page.locator(
      '#corePrice_feature_div .a-price .a-offscreen, ' +
        '#corePrice_desktop .a-price .a-offscreen, ' +
        '#apex_desktop .a-price .a-offscreen, ' +
        '#priceblock_ourprice, #priceblock_dealprice, #priceblock_saleprice'
    );
    this.productDescription = page.locator(
      '#feature-bullets, #productDescription, #bookDescription_feature_div'
    );
    this.productRating = page.locator(
      '#acrPopover, #averageCustomerReviews'
    );
    this.deliveryInformation = page.locator(
      '#deliveryBlockMessage, #ddmDeliveryMessage, #delivery-message, ' +
        '#mir-layout-DELIVERY_BLOCK'
    );
    this.unavailableIndicator = page.getByText(
      /unavailable|couldn't find|could not find|not available|page not found|looking for something/i
    );
    this.errorIndicator = page.locator(
      '#error-page-title, #errorPage, #error-page, [role="alert"]'
    );
  }
}

module.exports = AmazonProductPage;
