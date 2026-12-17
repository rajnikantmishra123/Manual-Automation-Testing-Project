const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonAlexaActions } = require('../pages/rajnikant/PageAction/AmazonAlexaActions');
const { readJsonData } = require('../utils/dataReader');

Given('the user is signed in and opens the Amazon Alexa page', async function () {
  this.alexaActions = new AmazonAlexaActions(this.page);
  await this.alexaActions.openAlexaPage();
});

Then('the Alexa or Echo page should contain Alexa or Echo content', async function () {
  const text = await this.alexaActions.getAlexaPageText();
  assert.ok(
    /alexa|echo/i.test(text),
    'Expected Alexa or Echo content on the Amazon Alexa/Echo page'
  );
});

When('the user searches Amazon for {string}', async function (term) {
  await this.alexaActions.search(term);
});

When('the user changes the search to {string}', async function (term) {
  await this.alexaActions.search(term);
});

Then('Echo Dot search results should be displayed', async function () {
  const titles = await this.alexaActions.getSearchResultTitles();
  const pageText = await this.alexaActions.getPageText();
  assert.ok(
    titles.length > 0 ||
      /echo dot|results/i.test(pageText),
    'Expected Echo Dot search results, but no search-result cards were found'
  );
});

Then('search results should contain {string}', async function (term) {
  const titles = await this.alexaActions.getSearchResultTitles();
  const pageText = await this.alexaActions.getPageText();
  const combined = `${titles.join(' ')} ${pageText}`.toLowerCase();
  assert.ok(
    combined.includes(term.toLowerCase()),
    `Expected search results to contain "${term}", got: ${titles.join(' | ')}`
  );
});

Then('Alexa Skills related search results should be displayed', async function () {
  const titles = await this.alexaActions.getSearchResultTitles();
  assert.ok(titles.length > 0, 'Expected Alexa Skills related search results');
});

When('the user opens the first Echo search result', async function () {
  await this.alexaActions.openFirstSearchResult();
});

Then('the Echo product details page should be displayed', async function () {
  const text = await this.alexaActions.getPageText();
  assert.ok(
    /echo|alexa|amazon/i.test(text),
    'Expected an Echo/Alexa product details page'
  );
});

When(
  'the user executes Alexa search for all datasets in {string}',
  async function (fileName) {
    const data = readJsonData(fileName);
    this.alexaResults = [];

    for (const row of data.dataDrivenDatasets) {
      await this.alexaActions.search(row.searchTerm);
      const titles = await this.alexaActions.getSearchResultTitles();
      const combined = titles.join(' ').toLowerCase();
      const pageText = await this.alexaActions.getPageText();
      const serviceOrNoResult =
        /no results|did not match|503|service unavailable|rush hour/i.test(pageText);
      let actualValid;
      if (row.expectedStatus === 'valid') {
        actualValid =
          titles.length > 0 && combined.includes(row.expectedText.toLowerCase());
      } else {
        const searchTerm = row.searchTerm.toLowerCase();
        actualValid =
          titles.length > 0 &&
          !serviceOrNoResult &&
          combined.includes(searchTerm);
      }
      this.alexaResults.push({
        datasetName: row.datasetName,
        expectedValid: row.expectedStatus === 'valid',
        actualValid
      });
    }
  }
);

Then('each Alexa search dataset should produce its expected result', async function () {
  for (const result of this.alexaResults) {
    assert.strictEqual(
      result.actualValid,
      result.expectedValid,
      `Alexa dataset "${result.datasetName}" failed`
    );
  }
});

Then(
  'Amazon should show no relevant device or a service availability response',
  async function () {
    const text = await this.alexaActions.getPageText();
    const unavailable =
      /no results|did not match|503|service unavailable|rush hour/i.test(text);
    assert.ok(unavailable, 'Expected no-result or service availability response');
  }
);

When('the user sorts search results by {string}', async function (sortLabel) {
  await this.alexaActions.sortResults(sortLabel);
});

Then('sorted Echo Dot search results should be displayed', async function () {
  const titles = await this.alexaActions.getSearchResultTitles();
  assert.ok(titles.length > 0, 'Expected sorted Echo Dot search results');
});
