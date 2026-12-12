const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');
const { readJsonData, readExcelData } = require('../../util/dataReader');

Given('I open the Amazon Audible page', async function () {
  await this.audibleActions.openAudiblePage();
});

Then('the Audible page and signed-in account should be visible', async function () {
  const page = await this.audibleActions.verifyStaticElements();
  assert.equal(page.logoVisible, true, 'Amazon logo should be visible');
  assert.equal(page.searchVisible, true, 'Search box should be visible');
  assert.equal(page.audibleVisible, true, 'Audible heading should be visible');
  assert.ok(page.greeting && !/sign in/i.test(page.greeting), 'Saved Amazon account should be signed in');
});

When('I search Audible for {string}', async function (query) {
  await this.audibleActions.searchAudible(query);
  this.audibleQuery = query;
});

Then('Audible search results should be displayed', async function () {
  const count = await this.audibleActions.getResultCount();
  this.scenarioNote = `${count} Audible results for "${this.audibleQuery}"`;
  assert.ok(count > 0, `Expected Audible results for "${this.audibleQuery}"`);
});

When('I sort Audible results by price low to high', async function () {
  await this.audibleActions.sortByPriceLowToHigh();
});

Then('Audible results should be sorted by increasing price', async function () {
  const prices = await this.audibleActions.getFirstTwoPrices();
  this.scenarioNote = `Prices: ${prices.join(', ')}`;
  assert.equal(prices.length, 2, `Expected two priced Audible results, got ${prices.length}`);
  assert.ok(prices[0] <= prices[1], `Expected ascending prices, got ${prices.join(', ')}`);
});

When('I open the first Audible result', async function () {
  this.productTitle = await this.audibleActions.openFirstProduct();
});

Then('the Audible product details should be displayed', async function () {
  assert.ok(this.productTitle, 'Audible product title should be visible');
});

Then('no results should match the Audible search', async function () {
  const result = await this.audibleActions.getNoResultsStatus(this.audibleQuery);
  this.scenarioNote = `${result.count} results; ${result.matches} title matches`;
  assert.equal(result.count, 0, `Expected zero results, got ${result.count}`);
  assert.equal(result.matches, 0, `Expected no title matching "${this.audibleQuery}"`);
});

When('I verify Audible searches from JSON file {string}', async function (file) {
  await verifyRows(this, readJsonData(file), 'JSON');
});

When('I verify Audible searches from Excel file {string}', async function (file) {
  await verifyRows(this, readExcelData(file), 'Excel');
});

Then('all Audible data rows should have results', async function () {
  assert.ok(this.audibleDataRows > 0, 'At least one JSON or Excel data row should be checked');
});

async function verifyRows(world, rows, source) {
  for (const row of rows) {
    await world.audibleActions.searchAudible(row.keyword);
    const count = await world.audibleActions.getResultCount();
    assert.ok(
      count >= Number(row.minimumResults),
      `${source} (${row.keyword}): expected at least ${row.minimumResults} results, got ${count}`
    );
    world.audibleDataRows = (world.audibleDataRows || 0) + 1;
  }
  world.scenarioNote = `${source}: ${rows.length} Audible searches`;
}
