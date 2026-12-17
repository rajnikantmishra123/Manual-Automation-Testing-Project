const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');
const ProductDetailsAction = require('../pages/gayatri/PageAction/ProductDetailsAction');
const {
  readPincodesFromExcel,
  readDataFromJson
} = require('../utils/gayatriTestDataReader');

function getAction(world) {
  if (!world.action || world.action.page !== world.session.page) {
    world.action = new ProductDetailsAction(world.session.page, world.session.context);
  }
  return world.action;
}

When('the user searches for {string} on Amazon', async function (productName) {
  await getAction(this).searchProduct(productName);
});

When('clicks a product from the search results', async function () {
  const action = getAction(this);
  await action.openProductFromSearchResults();
  this.session.page = action.page;
});

Then('the product page should open with the Add to Cart button', async function () {
  await getAction(this).verifyProductPageWithAddToCart();
});

Given('the user is on the {string} product page', async function (productName) {
  const action = getAction(this);
  await action.searchProduct(productName);
  await action.openProductFromSearchResults();
  this.session.page = action.page;
  await action.verifyProductPageWithAddToCart();
});

When(
  'the user switches to another available Color or Size variant towards {string}',
  async function (preferredColor) {
    this.variantResult = await getAction(this).switchVariant(preferredColor);
  }
);

Then('the product image and price or variant details should update dynamically', async function () {
  assert.ok(this.variantResult, 'Variant switch result should exist.');
  const { before, after } = this.variantResult;
  const changed =
    before.imageSrc !== after.imageSrc ||
    before.price !== after.price ||
    before.selectedColor !== after.selectedColor ||
    before.selectedSize !== after.selectedSize ||
    before.url !== after.url;
  assert.equal(changed, true, 'Expected product image, price, or variant to update dynamically.');
});

When('the user scrolls down the product page', async function () {
  await getAction(this).page.evaluate(() => window.scrollBy(0, 700));
});

Then(
  'the {string} and {string} static headings should display properly',
  async function (_headingOne, _headingTwo) {
    await getAction(this).verifyStaticProductHeadings();
  }
);

async function runExcelPincodeChecks(world, excelFilePath, sheetNames) {
  world.dataDrivenResults = world.dataDrivenResults || [];
  const excelRows = await readPincodesFromExcel(excelFilePath, sheetNames);
  assert.ok(
    excelRows.length > 0,
    `Expected rows in Excel file "${excelFilePath}"${sheetNames ? ` (sheet(s): "${sheetNames}")` : ''}.`
  );
  for (const row of excelRows) {
    const result = await getAction(world).checkValidDeliveryPincode(row.pincode);
    world.dataDrivenResults.push({ ...result, source: 'excel' });
  }
}

When(
  'the user checks delivery for valid pincodes from Excel sheet(s) {string} in {string}',
  async function (sheetNames, excelFilePath) {
    await runExcelPincodeChecks(this, excelFilePath, sheetNames);
  }
);

When(
  'the user checks delivery for valid pincodes from Excel file {string}',
  async function (excelFilePath) {
    await runExcelPincodeChecks(this, excelFilePath);
  }
);

When(
  'checks delivery for valid pincodes from JSON file {string}',
  async function (jsonFilePath) {
    this.dataDrivenResults = this.dataDrivenResults || [];
    const jsonData = readDataFromJson(jsonFilePath);
    for (const row of jsonData.validPincodes) {
      const result = await getAction(this).checkValidDeliveryPincode(row.pincode);
      this.dataDrivenResults.push({ ...result, source: 'json' });
    }
  }
);

Then('delivery date and location should display for all data-driven pincodes', async function () {
  assert.ok(
    this.dataDrivenResults && this.dataDrivenResults.length >= 2,
    'Expected data-driven pincode results from Excel and JSON files.'
  );
  const hasExcel = this.dataDrivenResults.some((item) => item.source === 'excel');
  const hasJson = this.dataDrivenResults.some((item) => item.source === 'json');
  assert.equal(hasExcel, true, 'Expected results from Excel test data.');
  assert.equal(hasJson, true, 'Expected results from JSON test data.');

  for (const res of this.dataDrivenResults) {
    assert.ok(
      res.locationText.includes(res.pincode),
      `Delivery location did not update for ${res.source} pincode ${res.pincode}.`
    );
    assert.ok(
      res.deliveryBlockText.length > 0,
      `Delivery date message was empty for ${res.source} pincode ${res.pincode}.`
    );
  }
});

When(
  'the user enters invalid pincode {string} in Deliver to and clicks Apply',
  async function (invalidPincode) {
    this.invalidPincodeError = await getAction(this).checkInvalidDeliveryPincode(invalidPincode);
  }
);

Then('an invalid pincode error message {string} should appear', async function (expectedMessage) {
  assert.match(
    this.invalidPincodeError,
    new RegExp(expectedMessage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'),
    `Expected error containing "${expectedMessage}", got "${this.invalidPincodeError}".`
  );
});
