const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');
const GiftCardsAction = require('../pages/gayatri/PageAction/GiftCardsAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../utils/gayatriTestDataReader');

function getGiftCardsAction(world) {
  if (!world.giftCardsAction || world.giftCardsAction.page !== world.session.page) {
    world.giftCardsAction = new GiftCardsAction(world.session.page, world.session.context);
  }
  return world.giftCardsAction;
}

When('the user opens the Gift Cards tab from the header navigation', async function () {
  await getGiftCardsAction(this).openGiftCardsStore();
});

When('opens a Gift Card product page', async function () {
  await getGiftCardsAction(this).openGiftCardProductPage();
});

Then('the Gift Card customization form should open cleanly', async function () {
  const visible = await getGiftCardsAction(this).obj.gcOrderForm.isVisible();
  assert.equal(visible, true, 'Expected Gift Card order customization form to be visible.');
});

When('the user switches Gift Card design and amount dynamically', async function () {
  this.dynamicGiftCardResult = await getGiftCardsAction(this).switchDesignAndAmountDynamically();
});

Then('the selected Gift Card design and amount should update dynamically', async function () {
  assert.ok(this.dynamicGiftCardResult?.asinAfter, 'Expected Gift Card design ASIN to update.');
});

Then('the static {string} and occasion headings should display properly', async function (_heading) {
  await getGiftCardsAction(this).verifyStaticGiftCardStoreHeadings();
});

When(
  'the user selects Gift Card amounts from Excel sheet(s) {string} in {string}',
  async function (sheetNames, excelFilePath) {
    this.giftCardAmountResults = this.giftCardAmountResults || [];
    const rows = await readRowsFromExcelSheet(excelFilePath, sheetNames);
    assert.ok(rows.length > 0, `Expected rows in Excel sheet(s) "${sheetNames}".`);
    for (const row of rows) {
      const res = await getGiftCardsAction(this).selectGiftCardAmount(row.amount, row.pickerIndex);
      this.giftCardAmountResults.push({ ...res, source: 'excel' });
    }
  }
);

When('selects Gift Card amounts from JSON file {string}', async function (jsonFilePath) {
  this.giftCardAmountResults = this.giftCardAmountResults || [];
  const jsonData = readDataFromJson(jsonFilePath);
  const amounts = jsonData.scenario4?.giftCardAmounts || [];
  assert.ok(amounts.length > 0, 'Expected scenario4.giftCardAmounts in JSON test data.');
  for (const item of amounts) {
    const res = await getGiftCardsAction(this).selectGiftCardAmount(item.amount, item.pickerIndex);
    this.giftCardAmountResults.push({ ...res, source: 'json' });
  }
});

Then('the Gift Card amount should update accurately for all data-driven denominations', async function () {
  assert.ok(this.giftCardAmountResults && this.giftCardAmountResults.length >= 2);
  assert.equal(this.giftCardAmountResults.some((r) => r.source === 'excel'), true);
  assert.equal(this.giftCardAmountResults.some((r) => r.source === 'json'), true);
});

When('the user clicks Add to Cart on a personalized Gift Card without uploading an image', async function () {
  this.giftCardValidationMsg = await getGiftCardsAction(this).submitGiftCardWithoutRequiredImage();
});

Then('a validation error message for missing Gift Card image should appear', async function () {
  assert.ok(
    this.giftCardValidationMsg && this.giftCardValidationMsg.length > 0,
    'Expected validation error message for missing Gift Card image.'
  );
});
