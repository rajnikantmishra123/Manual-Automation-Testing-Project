const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');
const { readJsonData, readExcelData } = require('../utils/dataReader');

// ============================================================================
// TC_01 [Static] Verify Amazon Women's Clothing page loads with all static UI elements
// ============================================================================
Given("I open the Amazon Women's Clothing page", async function () {
  await this.womensActions.openWomensClothingPage();
});

Then("the Women's Clothing page should load with all main static elements visible", async function () {
  const ui = await this.womensActions.verifyStaticElements();
  const signedIn = ui.greeting.length > 0 && !/sign in/i.test(ui.greeting);
  this.scenarioNote = `${this.browserName} | ${signedIn ? ui.greeting : 'Guest mode'}`;

  assert.equal(ui.logoVisible, true, 'Amazon logo should be visible');
  assert.equal(ui.searchVisible, true, 'Search bar should be visible');
  assert.equal(ui.navVisible, true, 'Navigation menu should be visible');
  assert.equal(ui.cartVisible, true, 'Cart icon should be visible');
});

// ============================================================================
// TC_02 [Positive] Search for women kurta and verify relevant products appear
// ============================================================================
Given("I open the Amazon homepage for Women's Clothing", async function () {
  await this.womensActions.openHomepage();
});

When("I search Women's Clothing for {string}", async function (keyword) {
  await this.womensActions.searchWomensProduct(keyword);
});

Then("matching Women's Clothing products with valid prices should be displayed", async function () {
  const stats = await this.womensActions.getSearchResultStats();
  this.scenarioNote = `${this.browserName} | ${stats.count} results, first ₹${stats.firstPrice}`;
  assert.ok(stats.count >= 1, `Expected >= 1 Women's Clothing result, got ${stats.count}`);
  assert.ok(stats.firstPrice > 0, `Expected valid product price > 0, got ${stats.firstPrice}`);
});

// ============================================================================
// TC_03 [Dynamic] Sort women dress search results by Price Low to High
// (Reuses: Given I open the Amazon homepage for Women's Clothing, When I search Women's Clothing for {string})
// ============================================================================
When("I sort the Women's Clothing results by Price Low to High", async function () {
  await this.womensActions.sortByPriceLowToHigh();
});

Then("sorted Women's Clothing products should appear dynamically", async function () {
  const stats = await this.womensActions.getSearchResultStats();
  this.scenarioNote = `${this.browserName} | Sorted ${stats.count} results, first ₹${stats.firstPrice}`;
  assert.ok(stats.count >= 1, `Expected sorted results >= 1, got ${stats.count}`);
  assert.ok(stats.firstPrice > 0, `Expected sorted price > 0, got ${stats.firstPrice}`);
});

// ============================================================================
// TC_04 [Dynamic] Open a Women's Clothing item, select size if needed, add to cart, and remove it
// (Reuses: Given I open the Amazon homepage for Women's Clothing, When I search Women's Clothing for {string})
// ============================================================================
When("I open an available Women's Clothing product and add it to the cart", async function () {
  await this.womensActions.openAvailableWomensProduct();
  this.addedTitle = await this.womensActions.addCurrentProductToCart();
});

Then("the Women's Clothing product should be added and cleaned up from the cart", async function () {
  const countAfterAdd = await this.womensActions.getCartCount();
  assert.ok(countAfterAdd >= 1, `Expected cart count >= 1 after adding Women's Clothing, got ${countAfterAdd}`);
  await this.womensActions.goToCartAndClear();
  const countAfterClear = await this.womensActions.getCartCount();
  this.scenarioNote = `${this.browserName} | Added & cleaned`;
  assert.equal(countAfterClear, 0, 'Cart should be empty after cleanup');
});

// ============================================================================
// TC_05 [Negative] Search for a non-existent Women's Clothing keyword and verify no results
// (Reuses: Given I open the Amazon homepage for Women's Clothing, When I search Women's Clothing for {string})
// ============================================================================
Then('no matching Women\'s Clothing products should be displayed', async function () {
  const res = await this.womensActions.getNoResultsStatus();
  this.scenarioNote = `${this.browserName} | ${res.matchingProductCount} matching products; no-results msg: ${res.msgVisible}`;
  assert.equal(
    res.matchingProductCount,
    0,
    `Expected 0 products matching the invalid search, got ${res.matchingProductCount}`
  );
});

// ============================================================================
// TC_06 [Parameterized] Search multiple Women's Clothing categories and verify results
// (Reuses: Given I open the Amazon homepage for Women's Clothing, When I search Women's Clothing for {string},
//          Then matching Women's Clothing products with valid prices should be displayed)
// ============================================================================

// ============================================================================
// TC_07 [Data-Driven] Search Women's Clothing products using external JSON and Excel files
// (Reuses: Given I open the Amazon homepage for Women's Clothing)
// ============================================================================
async function verifyWomensRows(world, rows, sourceLabel) {
  for (const row of rows) {
    await world.womensActions.searchWomensProduct(row.productName);
    const stats = await world.womensActions.getSearchResultStats();
    assert.ok(
      stats.count >= Number(row.minResults),
      `${sourceLabel} (${row.productName}): expected >= ${row.minResults} results, got ${stats.count}`
    );
    assert.ok(
      stats.firstPrice > 0,
      `${sourceLabel} (${row.productName}): expected price > 0, got ${stats.firstPrice}`
    );
  }
  world.scenarioNote = `${world.browserName} | ${sourceLabel} rows verified: ${rows.length}`;
}

When(
  "I verify Women's Clothing products from JSON file {string}",
  { timeout: 240 * 1000 },
  async function (filePath) {
    const rows = readJsonData(filePath);
    await verifyWomensRows(this, rows, 'JSON');
  }
);

When(
  "I verify Women's Clothing products from Excel file {string}",
  { timeout: 240 * 1000 },
  async function (filePath) {
    const rows = readExcelData(filePath);
    await verifyWomensRows(this, rows, 'Excel');
  }
);

When(
  "I verify Women's Clothing products from Excel file {string} sheet {string}",
  { timeout: 240 * 1000 },
  async function (filePath, sheetName) {
    const rows = readExcelData(filePath, sheetName);
    await verifyWomensRows(this, rows, 'Excel');
  }
);

Then("all external Women's Clothing data rows should be verified", async function () {
  assert.ok(this.scenarioNote && this.scenarioNote.includes('rows verified'), 'External data rows should be verified');
});
