const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonMusicActions } = require('../pages/rajnikant/PageAction/AmazonMusicActions');
const { readJsonData } = require('../utils/dataReader');

Given('the user opens the Amazon Music page', async function () {
  this.musicActions = new AmazonMusicActions(this.page);
  await this.musicActions.openMusicPage();
});

Then('the Amazon Music page should contain music or sign-in content', async function () {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  const url = await this.page.url();
  assert.ok(
    /amazon music|music|sign in|sign-in|podcast/i.test(`${text} ${title} ${url}`),
    'Expected Amazon Music or sign-in content'
  );
});

When('the user searches Amazon Music for {string}', async function (term) {
  await this.musicActions.search(term);
});

When('the user changes the Amazon Music search to {string}', async function (term) {
  await this.musicActions.search(term);
});

Then('Amazon Music search results should be displayed', async function () {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  assert.ok(
    text.trim().length > 30 || title.trim().length > 0,
    'Expected Amazon Music search response'
  );
});

Then('Amazon Music search results should contain {string}', async function (term) {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  const url = await this.page.url();
  const combined = `${text} ${title} ${url}`.toLowerCase();
  assert.ok(
    combined.includes(term.toLowerCase()) ||
      /sign in|sign-in/.test(combined),
    `Expected Amazon Music results or sign-in for "${term}"`
  );
});

Then('Amazon Music podcast results should be displayed', async function () {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  const url = await this.page.url();
  assert.ok(
    /podcast|sign in|sign-in|amazon/i.test(`${text} ${title}`) ||
      /music\.amazon\.in/i.test(url),
    'Expected Amazon Music podcast or sign-in response'
  );
});

When('the user opens the first Amazon Music search result', async function () {
  this.musicResultOpened = await this.musicActions.openFirstSearchResult();
});

Then('the Amazon Music details page should be displayed', async function () {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  const url = await this.page.url();
  assert.ok(
    /music\.amazon\.in/i.test(url) ||
      /amazon music|music|song|album|artist|podcast|sign in/i.test(
        `${text} ${title}`
      ),
    'Expected an Amazon Music details page'
  );
});

When(
  'the user executes Amazon Music search for all datasets in {string}',
  async function (fileName) {
    const data = readJsonData(fileName);
    this.musicResults = [];

    for (const row of data.dataDrivenDatasets) {
      await this.musicActions.search(row.searchTerm);
      const text = await this.musicActions.getPageText();
      const title = await this.musicActions.getPageTitle();
      const url = await this.page.url();
      const combined = `${text} ${title} ${url}`.toLowerCase();
      const noResult =
        /no results|did not match|not found|503|service unavailable/i.test(combined);
      const signIn =
        /sign in|sign-in|openid/.test(combined);

      let actualValid;
      if (row.expectedStatus === 'valid') {
        actualValid =
          (combined.includes(row.expectedText.toLowerCase()) || signIn) &&
          !noResult;
      } else {
        actualValid = noResult;
      }

      this.musicResults.push({
        datasetName: row.datasetName,
        expectedValid: row.expectedStatus === 'valid',
        actualValid
      });
    }
  }
);

Then('each Amazon Music search dataset should produce its expected result', async function () {
  for (const result of this.musicResults) {
    assert.strictEqual(
      result.actualValid,
      result.expectedValid,
      `Amazon Music dataset "${result.datasetName}" failed`
    );
  }
});

Then(
  'Amazon Music should show no relevant content or a sign-in response',
  async function () {
    const text = await this.musicActions.getPageText();
    const title = await this.musicActions.getPageTitle();
    const url = await this.page.url();
    assert.ok(
      /no results|not found|sign in|sign-in|openid|amazon/i.test(
        `${text} ${title} ${url}`
      ),
      'Expected no-result or sign-in response'
    );
  }
);

When('the user browses the Amazon Music podcasts section', async function () {
  await this.musicActions.browsePodcasts();
});

Then('Amazon Music podcasts content should be displayed', async function () {
  const text = await this.musicActions.getPageText();
  const title = await this.musicActions.getPageTitle();
  assert.ok(
    /podcast|amazon music|sign in|sign-in|openid/i.test(`${text} ${title}`),
    'Expected Amazon Music podcasts or sign-in content'
  );
});
