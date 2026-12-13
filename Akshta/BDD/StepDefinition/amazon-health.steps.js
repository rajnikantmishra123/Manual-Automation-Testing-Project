const { Given, When, Then } = require('@cucumber/cucumber');

Given(
  'the user is on Amazon homepage for health insurance',
  async function () {
    await this.amazonHealthActions.verifyAmazonHomepage();
  }
);

When('the user navigates to Health Insurance', async function () {
  await this.amazonHealthActions.navigateToHealthInsurance();
});

When('the user selects Myself', async function () {
  await this.amazonHealthActions.selectMyself();
});

When('the user adds the selected member', async function () {
  await this.amazonHealthActions.addSelectedMember();
});

When('the user enters age {string}', async function (age) {
  await this.amazonHealthActions.enterAge(age);
});

When('the user clicks Check Premium', async function () {
  await this.amazonHealthActions.clickCheckPremium();
});

Then('the Health Insurance page should open', async function () {
  await this.amazonHealthActions.verifyHealthInsurancePage();
});

Then('Myself should be selected', async function () {
  await this.amazonHealthActions.verifyMyselfSelected();
});

Then('age 25 should be accepted', async function () {
  await this.amazonHealthActions.verifyAgeAccepted();
});

Then(
  'the age validation message should be {string}',
  async function (expectedMessage) {
    await this.amazonHealthActions.verifyAgeValidation(expectedMessage);
  }
);
