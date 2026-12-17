const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonPayPage } = require('../pages/vrushali/bddPages/AmazonPayPage');

function getAmazonPayPage(world) {
  if (!world.amazonPayPage) {
    world.amazonPayPage = new AmazonPayPage(world.page);
  }
  return world.amazonPayPage;
}

Given('I open {string}', async function (url) {
  await getAmazonPayPage(this).openHome(url);
});

When('I click on Amazon Pay in the navigation bar', async function () {
  await getAmazonPayPage(this).clickAmazonPay();
});

When('I click on Add Money on the Amazon Pay page', async function () {
  await getAmazonPayPage(this).clickAddMoney();
});

When('I enter amount {string} in the add money wallet input', async function (amount) {
  await getAmazonPayPage(this).enterAddMoneyAmount(amount);
});

Then('I should see the add money error message {string}', async function (expectedMessage) {
  await getAmazonPayPage(this).expectAddMoneyError(expectedMessage);
});

When('I click on Add Gift Card on the Amazon Pay page', async function () {
  await getAmazonPayPage(this).clickAddGiftCard();
});

When('I enter gift card code {string}', async function (code) {
  await getAmazonPayPage(this).enterGiftCardCode(code);
});

When('I click on Add to Amazon Pay wallet button', async function () {
  await getAmazonPayPage(this).clickAddGiftCardToWallet();
});

Then('I should see the gift card error message {string}', async function (expectedMessage) {
  await getAmazonPayPage(this).expectGiftCardError(expectedMessage);
});

When('I click on {string} inside the travel section', async function (mode) {
  await getAmazonPayPage(this).selectTravelMode(mode);
});

When('I enter from location {string} and to location {string} for {string}', async function (fromCity, toCity, mode) {
  await getAmazonPayPage(this).enterTravelRoute(mode, fromCity, toCity);
});

When('I click on search for {string}', async function (mode) {
  await getAmazonPayPage(this).clickTravelSearch(mode);
});

Then('it should show the search results for {string}', async function (mode) {
  await getAmazonPayPage(this).expectTravelResults(mode);
});
