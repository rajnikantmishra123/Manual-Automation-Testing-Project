const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');
const testData = require('../../tests/BaseClass/testData');

Given('the user is logged into Amazon and on the Amazon Flights search widget', async function () {
  await this.flightsActions.navigateToFlights();
});

Then('the Flights search widget should display One Way, Round Trip, From, To, Date, and Travellers', async function () {
  await this.flightsActions.verifySearchWidgetLoaded();
});

When('the user clicks on the From airport box', async function () {
  await this.flightsActions.clickFromBox();
});

Then('the airport search input and suggested cities list should open dynamically', async function () {
  await this.flightsActions.verifyAirportDropdownOpened();
});

When('the user enters airport code {string} in the {string} box', async function (airportCode, field) {
  if (field.toLowerCase() === 'from') {
    await this.flightsActions.clickFromBox();
  } else {
    await this.flightsActions.clickToBox();
  }
  await this.flightsActions.typeAirportSearch(airportCode);
});

Then('the airport suggestion for {string} should appear dynamically', async function (airportCode) {
  await this.flightsActions.verifyAirportSuggestionVisible(airportCode);
});

When('the user sets From and To airports from test data', async function () {
  await this.flightsActions.selectFromAirport(testData.fromAirport.code);
  await this.flightsActions.selectToAirport(testData.toAirport.code);
});

When('the user clicks the Swap arrows icon', async function () {
  await this.flightsActions.clickSwapButton();
});

Then('the From and To airports should be interchanged dynamically', async function () {
  const fromText = await this.flightsActions.getFromText();
  const toText = await this.flightsActions.getToText();
  expect(fromText).toContain(testData.toAirport.code);
  expect(toText).toContain(testData.fromAirport.code);
});

When('the user selects the Round Trip option', async function () {
  await this.flightsActions.selectRoundTrip();
});

Then('the Return date field should become active', async function () {
  await this.flightsActions.verifyReturnDateActive();
});

When('the user switches back to the One Way option', async function () {
  await this.flightsActions.selectOneWay();
});

Then('the Return date field should revert to inactive state', async function () {
  await this.flightsActions.verifyReturnDateDisabled();
});

When('the user updates Adults and Cabin Class from test data', async function () {
  await this.flightsActions.selectTravellersAndCabin(
    testData.travellers.adults,
    testData.travellers.cabinClass
  );
});

Then('the Travellers summary should update dynamically', async function () {
  const summary = await this.flightsActions.getTravellersSummary();
  expect(summary).toContain(testData.travellers.expectedSummary);
});

When('the user sets the same airport from test data for both From and To', async function () {
  const sameCode = testData.negativeSameCity.code;
  await this.flightsActions.selectFromAirport(sameCode);
  await this.flightsActions.selectToAirport(sameCode);
});

When('the user clicks the Search Flights button', async function () {
  await this.flightsActions.clickSearchButton();
});

Then('the system should block the same-city flight search', async function () {
  expect(this.page.url()).toContain('/flights');
});

Then('the user should see the same-city validation error message', async function () {
  await this.flightsActions.verifySameCityValidationError(testData.negativeSameCity.expectedError);
});

Then(
  'promotional flight offer cards should render below the search widget',
  async function () {
    await this.flightsActions.verifyFlightOffersLoaded();
  }
);

Then('no matching airports should appear', async function () {
  await this.flightsActions.verifyNoMatchingAirport();
});