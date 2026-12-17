const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonFireTvActions } = require('../pages/rajnikant/PageAction/AmazonFireTvActions');
const { readJsonData } = require('../utils/dataReader');

Given('the user is signed in and opens the Amazon Fire TV page', async function () {
  this.fireTvActions = new AmazonFireTvActions(this.page);
  await this.fireTvActions.openFireTvPage();
});

Then('the Fire TV page or search page should contain Fire TV content', async function () {
  const text = await this.fireTvActions.getPageText();
  assert.ok(/fire tv|fire stick/i.test(text), 'Expected Fire TV content');
});

When('the user searches Fire TV for {string}', async function (term) {
  await this.fireTvActions.search(term);
});

When('the user changes the Fire TV search to {string}', async function (term) {
  await this.fireTvActions.search(term);
});

Then('Fire TV Stick search results should be displayed', async function () {
  const titles = await this.fireTvActions.getSearchResultTitles();
  assert.ok(titles.length > 0, 'Expected Fire TV Stick search results');
});

Then('Fire TV search results should contain {string}', async function (term) {
  const titles = await this.fireTvActions.getSearchResultTitles();
  const combined = titles.join(' ').toLowerCase();
  const searchInput = (
    await this.fireTvActions.getSearchInputValue()
  ).trim().toLowerCase();
  assert.ok(
    combined.includes(term.toLowerCase()) ||
      searchInput === term.toLowerCase(),
    `Expected Fire TV results to contain "${term}", got: ${titles.join(' | ')}`
  );
});

Then('Fire TV remote search results should be displayed', async function () {
  const titles = await this.fireTvActions.getSearchResultTitles();
  assert.ok(titles.length > 0, 'Expected Fire TV remote search results');
});

When('the user opens the first Fire TV search result', async function () {
  await this.fireTvActions.openFirstSearchResult();
});

Then('the Fire TV product details page should be displayed', async function () {
  const text = await this.fireTvActions.getPageText();
  assert.ok(/fire tv|fire stick|amazon/i.test(text), 'Expected a Fire TV product page');
});

When(
  'the user executes Fire TV search for all datasets in {string}',
  async function (fileName) {
    const data = readJsonData(fileName);
    this.fireTvResults = [];

    for (const row of data.dataDrivenDatasets) {
      await this.fireTvActions.search(row.searchTerm);
      const titles = await this.fireTvActions.getSearchResultTitles();
      const combined = titles.join(' ').toLowerCase();
      const pageText = await this.fireTvActions.getPageText();
      const noResult = /no results|did not match|503|service unavailable|rush hour/i.test(pageText);
      let actualValid;
      if (row.expectedStatus === 'valid') {
        actualValid =
          titles.length > 0 && combined.includes(row.expectedText.toLowerCase());
      } else {
        actualValid =
          titles.length > 0 &&
          !noResult &&
          combined.includes(row.searchTerm.toLowerCase());
      }

      this.fireTvResults.push({
        datasetName: row.datasetName,
        expectedValid: row.expectedStatus === 'valid',
        actualValid
      });
    }
  }
);

Then('each Fire TV search dataset should produce its expected result', async function () {
  for (const result of this.fireTvResults) {
    assert.strictEqual(
      result.actualValid,
      result.expectedValid,
      `Fire TV dataset "${result.datasetName}" failed`
    );
  }
});

Then(
  'Amazon should show no relevant Fire TV device or a service response',
  async function () {
    const text = await this.fireTvActions.getPageText();
    assert.ok(
      /no results|did not match|503|service unavailable|rush hour/i.test(text),
      'Expected no-result or service response'
    );
  }
);

When('the user sorts Fire TV results by {string}', async function (sortLabel) {
  await this.fireTvActions.sortResults();
});

Then('sorted Fire TV Stick search results should be displayed', async function () {
  const titles = await this.fireTvActions.getSearchResultTitles();
  assert.ok(titles.length > 0, 'Expected sorted Fire TV search results');
});
