const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');
const TodaysDealsAction = require('../pages/gayatri/PageAction/TodaysDealsAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../utils/gayatriTestDataReader');

function getDealsAction(world) {
  if (!world.dealsAction || world.dealsAction.page !== world.session.page) {
    world.dealsAction = new TodaysDealsAction(world.session.page, world.session.context);
  }
  return world.dealsAction;
}

When("the user opens the Today's Deals tab from the header navigation", async function () {
  this.dealsCount = await getDealsAction(this).openTodaysDealsPage();
});

Then("deal product cards should load cleanly on Today's Deals", async function () {
  assert.ok(this.dealsCount > 0, "Expected deal product cards on Today's Deals.");
});

When(
  'the user switches between {string} and {string} deal filters',
  async function (filterOne, filterTwo) {
    this.dynamicDealFilters = await getDealsAction(this).switchBetweenDealFilters([
      filterOne,
      filterTwo
    ]);
  }
);

Then('the deal filter state and deal cards should update dynamically', async function () {
  assert.ok(
    this.dynamicDealFilters && this.dynamicDealFilters.length === 2,
    'Expected 2 dynamic deal filters to apply.'
  );
});

Then("the static {string} and deal filter labels should display properly", async function (_heading) {
  await getDealsAction(this).verifyStaticDealsHeadings();
});

When(
  "the user filters Today's Deals with categories from Excel sheet(s) {string} in {string}",
  async function (sheetNames, excelFilePath) {
    this.dataDrivenDealResults = this.dataDrivenDealResults || [];
    const rows = await readRowsFromExcelSheet(excelFilePath, sheetNames);
    assert.ok(rows.length > 0, `Expected rows in Excel sheet(s) "${sheetNames}".`);
    for (const row of rows) {
      const res = await getDealsAction(this).selectDealCategory(row.category, row.testId);
      this.dataDrivenDealResults.push({ ...res, source: 'excel' });
    }
  }
);

When("filters Today's Deals with categories from JSON file {string}", async function (jsonFilePath) {
  this.dataDrivenDealResults = this.dataDrivenDealResults || [];
  const jsonData = readDataFromJson(jsonFilePath);
  const categories = jsonData.scenario3?.dealCategories || [];
  assert.ok(categories.length > 0, 'Expected scenario3.dealCategories in JSON test data.');
  for (const item of categories) {
    const res = await getDealsAction(this).selectDealCategory(item.category, item.testId);
    this.dataDrivenDealResults.push({ ...res, source: 'json' });
  }
});

Then('filtered deals should display for all data-driven categories', async function () {
  assert.ok(this.dataDrivenDealResults && this.dataDrivenDealResults.length >= 2);
  assert.equal(this.dataDrivenDealResults.some((r) => r.source === 'excel'), true);
  assert.equal(this.dataDrivenDealResults.some((r) => r.source === 'json'), true);
});

When("the user searches for invalid deal keyword {string} from Today's Deals", async function (keyword) {
  this.invalidDealResult = await getDealsAction(this).searchInvalidDealKeyword(keyword);
});

Then('a {string} deal search message should display', async function (expected) {
  assert.equal(this.invalidDealResult, expected);
});
