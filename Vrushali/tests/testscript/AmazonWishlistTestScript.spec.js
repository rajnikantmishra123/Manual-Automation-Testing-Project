const fs = require('fs');
const path = require('path');
const { expect, test } = require('@playwright/test');
const { AmazonWishlistActions } = require('../pageaction/AmazonWishlistActions');

const authFile = path.resolve(__dirname, '../../auth.json');
const wishlistProducts = require('../testdata/amazonWishlistProducts.json');

test.describe.serial('Amazon Wishlist Test Suite', () => {
  let wishlist;

  test.beforeEach(async ({ page }) => {
    if (!fs.existsSync(authFile)) {
      throw new Error(
        'Wishlist tests require Vrushali/auth.json. Create the signed-in session locally with "npm run auth".'
      );
    }

    wishlist = new AmazonWishlistActions(page);
    await wishlist.openHomePage();
  });

  test('TC_02 negative - requires a name when creating a wishlist', async () => {
    const result = await wishlist.tryCreateWishlistWithoutName();

    expect(result.validationMessage).toMatch(
      /(?:enter|provide|require|missing|empty).*(?:name|list)|(?:name|list).*(?:required|empty|missing)/i
    );
    expect(result.dialogStillVisible).toBe(true);
  });

  test('TS_04_TC_04 data-driven - adds products from external test data', async () => {
    test.setTimeout(480000);
    let existingAsins = await wishlist.getWishlistItemAsins();

    for (const productData of wishlistProducts) {
      await wishlist.openHomePage();
      const product = await wishlist.openProductFromSearch(productData.searchTerm);
      if (existingAsins.includes(product.asin)) {
        await wishlist.removeWishlistProduct(product.asin);
        existingAsins = await wishlist.getWishlistItemAsins();
      }
    }
    existingAsins = await wishlist.getWishlistItemAsins();

    const productsToAdd = [];
    const excludedAsins = [...existingAsins];
    for (const productData of wishlistProducts) {
      await wishlist.openHomePage();
      const product = await wishlist.openProductFromSearch(
        productData.searchTerm,
        excludedAsins
      );
      productsToAdd.push({ productData, product });
      excludedAsins.push(product.asin);
    }

    for (const fixture of productsToAdd) {
      expect(
        existingAsins,
        `TC_04 requires fixture product "${fixture.product.title}" not to be saved already.`
      ).not.toContain(fixture.product.asin);
    }

    for (const fixture of productsToAdd) {
      await wishlist.openProductByAsin(fixture.product.asin);
      await wishlist.addCurrentProductToTestList();
      const currentAsins = await wishlist.getWishlistItemAsins();
      expect(currentAsins.filter((asin) => asin === fixture.product.asin)).toHaveLength(1);
    }

    const finalAsins = await wishlist.getWishlistItemAsins();
    for (const fixture of productsToAdd) {
      expect(finalAsins.filter((asin) => asin === fixture.product.asin)).toHaveLength(1);
    }
  });

  test('TS_04_TC_01 positive - adds a wireless mouse to the test list', async () => {
    const existingAsins = await wishlist.getWishlistItemAsins();
    await wishlist.openHomePage();
    const product = await wishlist.openProductFromSearch(
      wishlistProducts[0].searchTerm,
      existingAsins
    );
    await wishlist.addCurrentProductToTestList();

    const savedAsins = await wishlist.getWishlistItemAsins();
    expect(savedAsins.filter((asin) => asin === product.asin)).toHaveLength(1);
  });

  test('TS_04_TC_02 negative - does not add the same product twice', async () => {
    const product = await wishlist.ensureProductSaved(wishlistProducts[0]);
    const countBefore = (await wishlist.getWishlistItemAsins()).filter(
      (asin) => asin === product.asin
    ).length;
    expect(countBefore).toBe(1);

    await wishlist.openProductByAsin(product.asin);
    await wishlist.addCurrentProductToTestList();

    const countAfter = (await wishlist.getWishlistItemAsins()).filter(
      (asin) => asin === product.asin
    ).length;
    expect(countAfter).toBe(1);
  });

  test('TS_04_TC_03 parameterized - removes only the selected product and restores the fixture', async () => {
    test.setTimeout(480000);
    const fixtureProducts = [];
    const selectedAsins = [];
    for (const productData of wishlistProducts) {
      const product = await wishlist.ensureProductSaved(
        productData,
        undefined,
        selectedAsins
      );
      fixtureProducts.push({
        productData,
        product,
      });
      selectedAsins.push(product.asin);
    }

    for (const fixture of fixtureProducts) {
      try {
        await wishlist.removeWishlistProduct(fixture.product.asin);
        const remainingAsins = await wishlist.getWishlistItemAsins();
        expect(remainingAsins).not.toContain(fixture.product.asin);
        for (const otherFixture of fixtureProducts) {
          if (otherFixture.product.asin !== fixture.product.asin) {
            expect(remainingAsins).toContain(otherFixture.product.asin);
          }
        }
      } finally {
        await wishlist.ensureProductSaved(fixture.productData, fixture.product.asin);
      }
    }
  });

  test('TS_04_TC_05 BDD - keeps a saved notebook after refreshing the list', async () => {
    const notebook = await wishlist.ensureProductSaved(wishlistProducts[1]);
    const beforeRefresh = await wishlist.getWishlistItemAsins();
    expect(beforeRefresh).toContain(notebook.asin);

    await wishlist.page.reload({ waitUntil: 'domcontentloaded' });
    await wishlist.assertAuthenticated();
    const afterRefresh = await wishlist.readWishlistItemAsins();
    expect(afterRefresh).toContain(notebook.asin);
    expect(afterRefresh.filter((asin) => asin === notebook.asin)).toHaveLength(1);
  });
});
