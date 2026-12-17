const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

Given('I am on Amazon.in customer review pages', async function () {
  await this.customerReviewsPage.actions.openHomePage();
});

When('I open customer reviews for {string}', async function (keyword) {
  await this.customerReviewsPage.actions.openReviewsForKeyword(keyword);
});

Then('the customer review page should be available', async function () {
  await this.customerReviewsPage.actions.assertReviewPageAvailable();
});

When('I search Amazon for the invalid keyword {string}', async function (keyword) {
  await this.customerReviewsPage.actions.openSearchResults(keyword);
});

Then('Amazon should show no search results', async function () {
  await this.customerReviewsPage.actions.assertNoSearchResults();
});

When('I filter reviews to {int} stars', async function (stars) {
  await this.customerReviewsPage.actions.applyStarFilter(stars);
});

Then(
  'all shown reviews should have {int} stars or an empty state should be shown',
  async function (stars) {
    await this.customerReviewsPage.actions.assertStarFilter(stars);
  }
);

When('I search Amazon reviews for {string}', async function (keyword) {
  await this.customerReviewsPage.actions.openSearchResults(keyword);
});

Then('Amazon should show search results for {string}', async function (keyword) {
  expect(
    await this.customerReviewsPage.actions.hasSearchResults(),
    `Amazon should return search results for "${keyword}".`
  ).toBe(true);
  expect(new URL(this.page.url()).searchParams.get('k')).toBe(keyword);
});

When('I sort reviews by most recent', async function () {
  await this.customerReviewsPage.actions.applyMostRecentSort();
});

Then('reviews should be ordered from newest to oldest', async function () {
  await this.customerReviewsPage.actions.assertMostRecentOrder();
});
