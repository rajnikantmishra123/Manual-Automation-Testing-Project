const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');
const CustomerServiceAction = require('../pages/gayatri/PageAction/CustomerServiceAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../utils/gayatriTestDataReader');

function getCustomerServiceAction(world) {
  if (!world.customerServiceAction || world.customerServiceAction.page !== world.session.page) {
    world.customerServiceAction = new CustomerServiceAction(world.session.page, world.session.context);
  }
  return world.customerServiceAction;
}

When('the user opens the Customer Service tab from the header navigation', async function () {
  await getCustomerServiceAction(this).openCustomerServiceFromHeader();
});

Then('the Customer Service Help Hub should open cleanly', async function () {
  const visible = await getCustomerServiceAction(this).obj.helpSearchInput.isVisible();
  assert.equal(visible, true, 'Expected Customer Service Help Hub search input to be visible.');
});

When(
  'the user switches between {string}, {string}, and {string} help tabs',
  async function (tabOne, tabTwo, tabThree) {
    this.dynamicHelpTabs = await getCustomerServiceAction(this).switchHelpTopicTabs([
      tabOne,
      tabTwo,
      tabThree
    ]);
  }
);

Then('each selected Help topic tab should become active dynamically', async function () {
  assert.ok(this.dynamicHelpTabs && this.dynamicHelpTabs.length === 3);
});

Then('the static Customer Service help headings and search bar should display properly', async function () {
  await getCustomerServiceAction(this).verifyStaticCustomerServiceLabels();
});

When(
  'the user searches Help topics from Excel sheet(s) {string} in {string}',
  async function (sheetNames, excelFilePath) {
    this.helpSearchResults = this.helpSearchResults || [];
    const rows = await readRowsFromExcelSheet(excelFilePath, sheetNames);
    assert.ok(rows.length > 0, `Expected rows in Excel sheet(s) "${sheetNames}".`);
    for (const row of rows) {
      const res = await getCustomerServiceAction(this).searchHelpTopic(row.topic);
      this.helpSearchResults.push({ ...res, source: 'excel' });
    }
  }
);

When('searches Help topics from JSON file {string}', async function (jsonFilePath) {
  this.helpSearchResults = this.helpSearchResults || [];
  const jsonData = readDataFromJson(jsonFilePath);
  const topics = jsonData.scenario5?.helpTopics || [];
  assert.ok(topics.length > 0, 'Expected scenario5.helpTopics in JSON test data.');
  for (const item of topics) {
    const res = await getCustomerServiceAction(this).searchHelpTopic(item.topic);
    this.helpSearchResults.push({ ...res, source: 'json' });
  }
});

Then('Help content should display cleanly for all data-driven topics', async function () {
  assert.ok(this.helpSearchResults && this.helpSearchResults.length >= 2);
  assert.equal(this.helpSearchResults.some((r) => r.source === 'excel'), true);
  assert.equal(this.helpSearchResults.some((r) => r.source === 'json'), true);
});

When('the user searches invalid Help query {string} on Customer Service', async function (query) {
  this.invalidHelpFallback = await getCustomerServiceAction(this).searchInvalidHelpQuery(query);
});

Then('Customer Service should handle the invalid query cleanly without errors', async function () {
  assert.ok(this.invalidHelpFallback && this.invalidHelpFallback.length > 0);
});
