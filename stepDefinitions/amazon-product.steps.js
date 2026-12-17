const { Given, When, Then } = require('@cucumber/cucumber');

Given('the user is on Amazon homepage', async function () {
  await this.amazonProductActions.verifyAmazonHomepage();
});

When(
  'the user searches for {string} and selects the first product',
  async function (productName) {
    await this.amazonProductActions.openFirstProduct(productName);
    this.page = this.amazonProductActions.page;
  }
);

When(
  'the user opens invalid product URL {string} in a new tab',
  async function (productUrl) {
    await this.amazonProductActions.openInvalidProductUrl(productUrl);
    this.page = this.amazonProductActions.page;
  }
);

Then('the product details page should open', async function () {
  await this.amazonProductActions.verifyProductDetailsPage();
});

Then('the product title should be displayed', async function () {
  await this.amazonProductActions.verifyProductTitle();
});

Then('the product image should be displayed', async function () {
  await this.amazonProductActions.verifyProductImage();
});

Then('the product price should be displayed', async function () {
  await this.amazonProductActions.verifyProductPrice();
});

Then('the product description should be available', async function () {
  await this.amazonProductActions.verifyProductDescription();
});

Then(
  'the product rating should be displayed if available',
  async function () {
    await this.amazonProductActions.verifyProductRatingIfAvailable();
  }
);

Then(
  'delivery information should be displayed if available',
  async function () {
    await this.amazonProductActions.verifyDeliveryIfAvailable();
  }
);

Then(
  'Amazon should handle the invalid product URL gracefully',
  async function () {
    await this.amazonProductActions.verifyInvalidUrlHandling();
  }
);

Then(
  'unavailable product handling should be graceful',
  async function () {
    await this.amazonProductActions.verifyUnavailableProductHandling();
  }
);
