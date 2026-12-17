const { Given, When, Then } = require('@cucumber/cucumber');

Given('User navigates to Amazon homepage', async function () {
  await this.page.goto('https://www.amazon.in/', {
    waitUntil: 'domcontentloaded',
  });
});

Given('User navigates to Amazon Pay section', async function () {
  await this.amazonPayActions.navigateToAmazonPay();
});

When('User clicks on Mobile Recharge link', async function () {
  await this.amazonPayActions.clickMobileRecharge();
});

Then('Mobile Recharge page should be displayed', async function () {
  await this.amazonPayActions.verifyMobileRechargePage();
});

When('User enters mobile number {string}', async function (mobileNumber) {
  await this.amazonPayActions.enterMobileNumber(mobileNumber);
});

When(
  'User enters invalid mobile number {string}',
  async function (mobileNumber) {
    await this.amazonPayActions.enterMobileNumber(mobileNumber);
    await this.amazonPayActions.blurMobileNumber();
  }
);

When('User clicks on Continue button', async function () {
  await this.amazonPayActions.clickContinue();
});

Then(
  'User should be allowed to proceed to the next step',
  async function () {
    await this.amazonPayActions.verifyMobileNumberAccepted('9876543210');
  }
);

Then(
  'User should see validation message {string}',
  async function (expectedMessage) {
    await this.amazonPayActions.verifyValidationMessage(expectedMessage);
  }
);

Then(
  'the empty mobile number should not proceed',
  async function () {
    await this.amazonPayActions.verifyEmptyNumberNotProceed();
  }
);

When(
  'User clicks on Continue button without entering mobile number',
  async function () {
    await this.amazonPayActions.clickContinue();
  }
);
