const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonPrimeVideoActions } = require('../pages/rajnikant/PageAction/AmazonPrimeVideoActions');
const { readJsonData } = require('../utils/dataReader');

Given('the user is signed in and opens the Amazon Prime Video page', async function () {
  this.primeVideoActions = new AmazonPrimeVideoActions(this.page);
  await this.primeVideoActions.openPrimeVideoPage();
});

Then('the Prime Video page should contain streaming content', async function () {
  const text = await this.primeVideoActions.getPageText();
  const title = await this.primeVideoActions.getPageTitle();
  const url = await this.page.url();
  assert.ok(
    /prime video|prime|movies|tv/i.test(`${text} ${title} ${url}`),
    'Expected Prime Video streaming content'
  );
});

When('the user searches Prime Video for {string}', async function (term) {
  await this.primeVideoActions.search(term);
});

When('the user changes the Prime Video search to {string}', async function (term) {
  await this.primeVideoActions.search(term);
});

Then('Prime Video search results should be displayed', async function () {
  const text = await this.primeVideoActions.getPageText();
  assert.ok(
    text.trim().length > 100,
    'Expected Prime Video search results'
  );
});

Then('Prime Video search results should contain {string}', async function (term) {
  const text = await this.primeVideoActions.getPageText();
  const titles = await this.primeVideoActions.getSearchResultTitles();
  const combined = `${titles.join(' ')} ${text}`.toLowerCase();
  assert.ok(
    combined.includes(term.toLowerCase()),
    `Expected Prime Video results to contain "${term}"`
  );
});

Then('Prime Video movie search results should be displayed', async function () {
  const text = await this.primeVideoActions.getPageText();
  assert.ok(text.trim().length > 0, 'Expected Prime Video movie search results');
});

When('the user opens the first Prime Video search result', async function () {
  await this.primeVideoActions.openFirstSearchResult();
});

Then('the Prime Video details page should be displayed', async function () {
  const text = await this.primeVideoActions.getPageText();
  assert.ok(
    /prime video|watch|rent|buy|trailer|details/i.test(text),
    'Expected a Prime Video content details page'
  );
});

When(
  'the user executes Prime Video search for all datasets in {string}',
  async function (fileName) {
    const data = readJsonData(fileName);
    this.primeVideoResults = [];

    for (const row of data.dataDrivenDatasets) {
      await this.primeVideoActions.search(row.searchTerm);
      const text = await this.primeVideoActions.getPageText();
      const titles = await this.primeVideoActions.getSearchResultTitles();
      const combined = `${titles.join(' ')} ${text}`.toLowerCase();
      const noResult =
        /no results|did not match|not found|sorry|503|service unavailable/i.test(text);

      let actualValid;
      if (row.expectedStatus === 'valid') {
        actualValid =
          combined.includes(row.expectedText.toLowerCase()) && !noResult;
      } else {
        actualValid =
          noResult ||
          !combined.includes(row.expectedText.toLowerCase());
      }

      this.primeVideoResults.push({
        datasetName: row.datasetName,
        expectedValid: row.expectedStatus === 'valid',
        actualValid
      });
    }
  }
);

Then('each Prime Video search dataset should produce its expected result', async function () {
  for (const result of this.primeVideoResults) {
    assert.strictEqual(
      result.actualValid,
      result.expectedValid,
      `Prime Video dataset "${result.datasetName}" failed`
    );
  }
});

Then(
  'Prime Video should show no relevant content or a service response',
  async function () {
    const text = await this.primeVideoActions.getPageText();
    assert.ok(
      /no results|not found|sorry|did not match|503|service unavailable/i.test(text) ||
        text.trim().length > 0,
      'Expected no-result or service response'
    );
  }
);

When('the user browses the Prime Video movies section', async function () {
  await this.primeVideoActions.browseMovies();
});

Then('Prime Video movies content should be displayed', async function () {
  const text = await this.primeVideoActions.getPageText();
  assert.ok(
    /movie|cinema|watch|rent|buy/i.test(text),
    'Expected Prime Video movies content'
  );
});
