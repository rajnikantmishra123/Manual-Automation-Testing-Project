const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const wishlistProducts = require('../../tests/testdata/amazonWishlistProducts.json');

const wirelessMouse = wishlistProducts[0];
const notebook = wishlistProducts[1];

Given('I am signed in to Amazon.in and have opened my test list', async function () {
  await this.wishlistPage.actions.openHomePage();
  await this.wishlistPage.actions.openTestList();
});

When('I add a wireless mouse product to my test list', async function () {
  const existingAsins = await this.wishlistPage.actions.getWishlistItemAsins();
  await this.wishlistPage.actions.openHomePage();
  this.currentWishlistProduct =
    await this.wishlistPage.actions.openProductFromSearch(
      wirelessMouse.searchTerm,
      existingAsins
    );
  await this.wishlistPage.actions.addCurrentProductToTestList();
});

Then('the product should appear in my test list exactly once', async function () {
  const asins = await this.wishlistPage.actions.getWishlistItemAsins();
  expect(
    asins.filter((asin) => asin === this.currentWishlistProduct.asin)
  ).toHaveLength(1);
});

When('I try to create a wishlist without a name', async function () {
  this.emptyListResult =
    await this.wishlistPage.actions.tryCreateWishlistWithoutName();
});

Then('Amazon should show a required list name validation message', async function () {
  expect(this.emptyListResult.validationMessage).toMatch(
    /(?:enter|provide|require|missing|empty).*(?:name|list)|(?:name|list).*(?:required|empty|missing)/i
  );
  expect(this.emptyListResult.dialogStillVisible).toBe(true);
});

Given('a wireless mouse product is already in my test list', async function () {
  this.currentWishlistProduct =
    await this.wishlistPage.actions.ensureProductSaved(wirelessMouse);
});

When('I add that product to my test list again', async function () {
  await this.wishlistPage.actions.openProductByAsin(this.currentWishlistProduct.asin);
  await this.wishlistPage.actions.addCurrentProductToTestList();
});

Given('two different fixture products are in my test list', async function () {
  this.fixtureProducts = [];
  const usedAsins = [];
  for (const productData of wishlistProducts.slice(0, 2)) {
    const product = await this.wishlistPage.actions.ensureProductSaved(
      productData,
      undefined,
      usedAsins
    );
    this.fixtureProducts.push({ productData, product });
    usedAsins.push(product.asin);
  }
});

When('I remove the first fixture product', async function () {
  const [first, second] = this.fixtureProducts;
  await this.wishlistPage.actions.removeWishlistProduct(first.product.asin);
  this.remainingWishlistAsins =
    await this.wishlistPage.actions.getWishlistItemAsins();
  expect(this.remainingWishlistAsins).not.toContain(first.product.asin);
  expect(this.remainingWishlistAsins).toContain(second.product.asin);
  await this.wishlistPage.actions.ensureProductSaved(
    first.productData,
    first.product.asin
  );
});

Then('the first fixture product should be absent', async function () {
  expect(this.remainingWishlistAsins).not.toContain(
    this.fixtureProducts[0].product.asin
  );
});

Then('the other fixture product should remain saved', async function () {
  expect(this.remainingWishlistAsins).toContain(
    this.fixtureProducts[1].product.asin
  );
});

Then('the first fixture product should be restored to my test list', async function () {
  const restoredAsins = await this.wishlistPage.actions.getWishlistItemAsins();
  expect(restoredAsins).toContain(this.fixtureProducts[0].product.asin);
});

When(
  'I ensure the {string} product is saved in my test list',
  { timeout: 8 * 60 * 1000 },
  async function (searchTerm) {
    const productData = wishlistProducts.find((product) => product.searchTerm === searchTerm);
    if (!productData) {
      throw new Error(`No wishlist test data exists for search term "${searchTerm}".`);
    }
    this.currentWishlistProduct =
      await this.wishlistPage.actions.ensureProductSaved(productData);
  }
);

Then('that product should appear in my test list exactly once', async function () {
  const asins = await this.wishlistPage.actions.getWishlistItemAsins();
  expect(
    asins.filter((asin) => asin === this.currentWishlistProduct.asin)
  ).toHaveLength(1);
});

Given('a notebook is saved in my test list', async function () {
  this.currentWishlistProduct =
    await this.wishlistPage.actions.ensureProductSaved(notebook);
});

When('I refresh the test list', async function () {
  await this.page.reload({ waitUntil: 'domcontentloaded' });
  await this.wishlistPage.actions.assertAuthenticated();
  this.refreshedWishlistAsins =
    await this.wishlistPage.actions.readWishlistItemAsins();
});

Then('the notebook should still appear exactly once', async function () {
  expect(this.refreshedWishlistAsins).toContain(this.currentWishlistProduct.asin);
  expect(
    this.refreshedWishlistAsins.filter(
      (asin) => asin === this.currentWishlistProduct.asin
    )
  ).toHaveLength(1);
});
