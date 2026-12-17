const assert = require('assert');
const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonAddressActions } = require('../pages/rajnikant/PageAction/AmazonAddressActions');
const { readJsonData, readExcelData } = require('../utils/dataReader');
const { logStatus } = require('../utils/helpers');

// Background step: runs before each scenario
Given('the user is signed in and opens the Amazon Add Address page', async function () {
  this.addressActions = new AmazonAddressActions(this.page);
  await this.addressActions.openAddAddressForm();
});

// ==================== AMZ_ADDR_TC01 (Static + Positive) ====================
When('the user enters valid static address details from JSON', async function () {
  const data = readJsonData('addressData.json');
  this.currentAddress = data.validAddress;
  await this.addressActions.fillAddressForm(this.currentAddress);
});

When('the user clicks on Add Address button', async function () {
  await this.addressActions.clickAddAddress();
});

Then('the address should be saved and displayed in Your Addresses', async function () {
  const isSaved = await this.addressActions.isAddressSavedAndDisplayed(this.currentAddress.fullName);
  assert.strictEqual(
    isSaved,
    true,
    `Expected address for "${this.currentAddress.fullName}" to be saved and displayed in Your Addresses`
  );
});

// ==================== AMZ_ADDR_TC02 (Negative - Empty Fields) ====================
When('the user leaves all mandatory address fields empty', async function () {
  await this.addressActions.clearAddressForm();
});

Then(/^required field validation messages (?:should )?appears?$/, async function () {
  const errors = await this.addressActions.getValidationErrors();
  assert.ok(
    errors.length > 0,
    'Expected required field validation error messages to appear, but none were found'
  );
});

// ==================== AMZ_ADDR_TC03 (Negative - Invalid Mobile) ====================
When('the user enters address details with an invalid mobile number', async function () {
  const data = readJsonData('addressData.json');
  await this.addressActions.fillAddressForm(data.invalidMobileAddress);
});

Then(/^the system should rejects? the invalid mobile number$/, async function () {
  const errors = await this.addressActions.getValidationErrors();
  const stillOnAddPage = this.page.url().includes('/add');
  assert.ok(
    errors.length > 0 && stillOnAddPage,
    `Expected invalid mobile number to be rejected. Errors found: ${JSON.stringify(errors)}`
  );
});

// ==================== Shared Helper for Data-Driven (JSON & Excel) ====================
async function runDataDrivenValidation(addressActions, datasets) {
  const results = [];
  for (const row of datasets) {
    await addressActions.openAddAddressForm();
    await addressActions.fillAddressForm(row);
    await addressActions.clickAddAddress();

    const errors = await addressActions.getValidationErrors();
    const isSaved = await addressActions.isAddressSavedAndDisplayed(row.fullName);
    const actualValid = isSaved && errors.length === 0;
    const expectedValid = row.expectedStatus === 'valid';

    logStatus(
      actualValid === expectedValid ? 'PASS' : 'FAIL',
      `Dataset: ${row.datasetName} | Expected valid=${expectedValid}, Actual valid=${actualValid}`
    );

    results.push({
      datasetName: row.datasetName,
      expectedValid,
      actualValid,
      errors
    });
  }
  return results;
}

function assertDataDrivenResults(results, sourceLabel) {
  for (const result of results) {
    assert.strictEqual(
      result.actualValid,
      result.expectedValid,
      `${sourceLabel} Dataset "${result.datasetName}" failed! Expected valid=${result.expectedValid}, got valid=${result.actualValid} (Errors: ${JSON.stringify(result.errors)})`
    );
  }
}

// ==================== AMZ_ADDR_TC04 (Data-Driven - JSON) ====================
When(
  'the user executes address form validation for all datasets in {string}',
  async function (jsonFileName) {
    const data = readJsonData(jsonFileName);
    this.jsonResults = await runDataDrivenValidation(this.addressActions, data.dataDrivenDatasets);
  }
);

Then('each dataset from JSON should produce its expected validation result', async function () {
  assertDataDrivenResults(this.jsonResults, 'JSON');
});

// ==================== AMZ_ADDR_TC04 (Data-Driven - Excel) ====================
When(
  'the user executes address form validation for all datasets in Excel {string}',
  async function (excelFilePath) {
    const rows = readExcelData(excelFilePath, 'AddressTestData');
    this.excelResults = await runDataDrivenValidation(this.addressActions, rows);
  }
);

Then('each dataset from Excel should produce its expected validation result', async function () {
  assertDataDrivenResults(this.excelResults, 'Excel');
});

// ==================== AMZ_ADDR_TC05 (Parameterized) ====================
When(
  'the user enters {string}, {string}, {string}, {string}, {string} and {string}',
  async function (fullName, mobile, pinCode, houseDetails, area, city) {
    this.currentAddress = { fullName, mobile, pinCode, houseDetails, area, city };
    await this.addressActions.fillAddressForm(this.currentAddress);
  }
);

Then(
  'the address for {string} should be saved and displayed in Your Addresses',
  async function (fullName) {
    const isSaved = await this.addressActions.isAddressSavedAndDisplayed(fullName);
    assert.strictEqual(
      isSaved,
      true,
      `Expected parameterized address for "${fullName}" to be saved and displayed in Your Addresses`
    );
  }
);

// ==================== AMZ_ADDR_TC06 (Dynamic PIN Code) ====================
When('the user enters first valid PIN code {string}', async function (pinCode) {
  this.locationInfo = await this.addressActions.enterPinCodeAndGetLocation(pinCode);
});

Then(
  'the location should reflect city {string} and state {string}',
  async function (expectedCity, expectedState) {
    assert.ok(
      this.locationInfo.city.toUpperCase().includes(expectedCity.toUpperCase()) ||
        this.locationInfo.state.toUpperCase().includes(expectedState.toUpperCase()),
      `Expected city "${expectedCity}" or state "${expectedState}", got city="${this.locationInfo.city}", state="${this.locationInfo.state}"`
    );
  }
);

When('the user changes the PIN code to {string}', async function (newPinCode) {
  this.locationInfo = await this.addressActions.enterPinCodeAndGetLocation(newPinCode);
});

Then(
  'the location should update to city {string} and state {string}',
  async function (expectedCity, expectedState) {
    assert.ok(
      this.locationInfo.city.toUpperCase().includes(expectedCity.toUpperCase()) ||
        this.locationInfo.state.toUpperCase().includes(expectedState.toUpperCase()),
      `Expected updated city "${expectedCity}" or state "${expectedState}", got city="${this.locationInfo.city}", state="${this.locationInfo.state}"`
    );
  }
);

// ==================== AMZ_ADDR_TC07 (Negative - Invalid PIN Code) ====================
When('the user enters address details with an invalid PIN code', async function () {
  const data = readJsonData('addressData.json');
  await this.addressActions.fillAddressForm(data.invalidPinAddress);
});

Then(/^the system should displays? an invalid PIN code error message$/, async function () {
  const errors = await this.addressActions.getValidationErrors();
  const stillOnAddPage = this.page.url().includes('/add');
  assert.ok(
    errors.length > 0 && stillOnAddPage,
    `Expected invalid PIN code error message, got errors: ${JSON.stringify(errors)}`
  );
});
