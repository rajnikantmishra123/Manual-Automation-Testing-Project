const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');
const { readJsonData, readExcelData } = require('../../util/dataReader');

Given('I open Handloom and Handicrafts through the All menu', async function () {
  const result = await this.browseActions.openThroughAllMenu('handloom');
  this.menuLinkFound = result.menuLinkFound;
});

Given('I open the Clearance Store through the All menu', async function () {
  const result = await this.browseActions.openThroughAllMenu('clearance');
  this.menuLinkFound = result.menuLinkFound;
});

Given('I search Amazon for {string}', async function (query) {
  await this.browseActions.search(query);
});

Then('the Handloom page and signed-in Amazon account should be visible', async function () {
  const page = this.browseActions.browsePage;
  assert.equal(await page.amazonLogo.isVisible(), true, 'Amazon logo should be visible');
  assert.equal(await page.searchBox.isVisible(), true, 'Amazon search should be visible');

  const greeting = (await page.accountGreeting.innerText()).trim();
  assert.ok(greeting && !/sign in/i.test(greeting), 'Saved Amazon account must be signed in; run npm run auth:save first');
  assert.ok((await this.browseActions.getResultSummary()).count > 0, 'Handloom product listings should be visible');
});

Then('Handloom product cards and product images should be visible', async function () {
  const summary = await this.browseActions.getResultSummary();
  const searchTerm = await this.browseActions.browsePage.searchBox.inputValue();
  const pageTitle = await this.browseActions.page.title();
  assert.ok(summary.count > 0, 'Expected Handloom product cards');
  assert.ok(
    /handloom|handicrafts/i.test(`${searchTerm} ${pageTitle}`),
    'Expected the page title or search heading to identify Handloom and Handicrafts'
  );
  assert.ok(
    await this.browseActions.browsePage.searchResults.first().locator('img').first().isVisible(),
    'Expected a visible product image'
  );
});

When('I apply the {string} filter if available', async function (label) {
  this.filterApplied = await this.browseActions.applyFilter(label);
  this.filterLabel = label;
});

Then('the Handloom filter result should be handled correctly', async function () {
  const summary = await this.browseActions.getResultSummary();
  assert.ok(summary.count > 0 || summary.hasNoResults, 'Expected filtered products or an explicit no-results state');
  this.scenarioNote = this.filterApplied
    ? `${this.filterLabel}: ${summary.count} results`
    : `${this.filterLabel} is not available for these results`;
});

When('I apply Handloom filters from JSON file {string}', async function (file) {
  this.handloomFiltersApplied = await applyFilters(this.browseActions, readJsonData(file));
});

When('I apply Handloom filters from Excel file {string}', async function (file) {
  this.handloomFiltersApplied = (this.handloomFiltersApplied || 0) +
    await applyFilters(this.browseActions, readExcelData(file));
});

Then('multiple Handloom filters should return matching products', async function () {
  const summary = await this.browseActions.getResultSummary();
  assert.ok(this.handloomFiltersApplied > 0, 'At least one available Handloom filter should be applied');
  assert.ok(summary.count > 0, 'Expected products after applying available Handloom filters');
});

When('I apply an available Handloom filter and clear it', async function () {
  const labels = ['Eligible for Pay On Delivery', '4 Stars & Up', 'Include Out of Stock'];
  for (const label of labels) {
    if (await this.browseActions.applyFilter(label)) {
      this.filterLabel = label;
      this.filtersCleared = await this.browseActions.clearFilters();
      return;
    }
  }
  throw new Error('No Handloom filter was available to exercise the clear-filter control');
});

Then('the Handloom results should return without selected filters', async function () {
  const summary = await this.browseActions.getResultSummary();
  const currentUrl = new URL(this.browseActions.page.url());
  const hasRefinement = [...currentUrl.searchParams.keys()].some(
    (key) => key === 'rh' || key.startsWith('p_')
  );
  assert.ok(summary.count > 0, 'Expected results after clearing filters');
  assert.equal(hasRefinement, false, 'Filter refinements should be absent after clearing');
  this.scenarioNote = this.filtersCleared.clearedInPage ? 'Cleared from filter panel' : 'Returned to unfiltered search';
});

Then('the Clearance page and signed-in Amazon account should be visible', async function () {
  const page = this.browseActions.browsePage;
  assert.equal(await page.amazonLogo.isVisible(), true, 'Amazon logo should be visible');
  const pageTitle = await this.browseActions.page.title();
  const bodyText = await this.browseActions.page.locator('body').innerText();
  const categories = await this.browseActions.getVisibleCategoryNames();
  assert.ok(
    /clearance|outlet/i.test(`${pageTitle}\n${bodyText.slice(0, 3000)}`) || categories.length > 0,
    'Clearance Store content or category navigation should be visible'
  );
  const greeting = (await page.accountGreeting.innerText()).trim();
  assert.ok(greeting && !/sign in/i.test(greeting), 'Saved Amazon account must be signed in; run npm run auth:save first');
});

Then('visible Clearance Store category names should be listed', async function () {
  const names = await this.browseActions.getVisibleCategoryNames();
  assert.ok(names.length > 0, 'Expected visible category links in the left navigation');
  this.scenarioNote = `Visible category links: ${names.slice(0, 5).join(', ')}`;
});

When('I select the {string} Clearance category', async function (category) {
  this.categoryLinkFound = await this.browseActions.openSidebarCategory(category);
});

Then('Clearance products should be displayed', async function () {
  const summary = await this.browseActions.getResultSummary();
  assert.ok(summary.count > 0, 'Expected products for the selected Clearance category');
});

Then('Clearance product price and available deal or rating details should be visible', async function () {
  const summary = await this.browseActions.getResultSummary();
  assert.ok(summary.count > 0, 'Expected Clearance product cards');
  assert.ok(summary.firstPrice > 0, 'Expected a valid price on the first Clearance product');
  this.scenarioNote =
    `Price ₹${summary.firstPrice}; deal ${summary.firstDeal || 'not listed'}; rating ${summary.firstRating || 'not listed'}`;
});

When('I apply Clearance filters from JSON file {string}', async function (file) {
  this.clearanceFiltersApplied = await applyFilters(this.browseActions, readJsonData(file));
});

When('I apply Clearance filters from Excel file {string}', async function (file) {
  this.clearanceFiltersApplied = (this.clearanceFiltersApplied || 0) +
    await applyFilters(this.browseActions, readExcelData(file));
});

Then('the Clearance filter result should be handled correctly', async function () {
  const summary = await this.browseActions.getResultSummary();
  assert.ok(summary.count > 0 || summary.hasNoResults, 'Expected matching products or a clear no-results state');
  this.scenarioNote = `${this.clearanceFiltersApplied || 0} filters applied; ${summary.count} results`;
});

When('I verify Clearance product details from JSON file {string}', async function (file) {
  this.clearanceRowsVerified = await verifyProductRows(this.browseActions, readJsonData(file), 'JSON');
});

When('I verify Clearance product details from Excel file {string}', async function (file) {
  this.clearanceRowsVerified = (this.clearanceRowsVerified || 0) +
    await verifyProductRows(this.browseActions, readExcelData(file), 'Excel');
});

Then('all Clearance product data rows should have valid details', async function () {
  assert.ok(this.clearanceRowsVerified > 0, 'Expected at least one product row from JSON or Excel');
});

async function applyFilters(actions, rows) {
  let appliedCount = 0;
  for (const row of rows) {
    if (await actions.applyFilter(row.label)) appliedCount++;
  }
  return appliedCount;
}

async function verifyProductRows(actions, rows, source) {
  for (const row of rows) {
    await actions.search(row.query);
    const summary = await actions.getResultSummary();
    assert.ok(
      summary.count >= Number(row.minimumResults),
      `${source} (${row.query}): expected at least ${row.minimumResults} products, got ${summary.count}`
    );
    const product = await actions.openFirstProduct();
    assert.ok(product.title, `${source} (${row.query}): product title should be visible`);
    assert.ok(product.imageVisible, `${source} (${row.query}): product image should be visible`);
    assert.ok(
      product.price > 0 || product.availability,
      `${source} (${row.query}): product price or availability should be visible`
    );
  }
  return rows.length;
}
