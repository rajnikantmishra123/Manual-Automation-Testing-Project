const { Given, When, Then } = require('@cucumber/cucumber');
const { AmazonProductVariantPage } = require('../pages/vrushali/bddPages/AmazonProductVariantPage');

function getProductVariantPage(world) {
  if (!world.productVariantPage) {
    world.productVariantPage = new AmazonProductVariantPage(world.page, world.context);
  }
  return world.productVariantPage;
}

Given('I open Amazon.in for product variant testing', async function () {
  await getProductVariantPage(this).openHomePage();
});

When(
  'I search for {string} and open the product with ASIN {string}',
  async function (searchTerm, asin) {
    await getProductVariantPage(this).searchAndOpenProduct(searchTerm, asin);
  }
);

When('I select the available {string} variant {string}', async function (kind, label) {
  await getProductVariantPage(this).selectVariant(kind.toLowerCase(), label);
});

When('I select an available size', async function () {
  await getProductVariantPage(this).selectAvailableSize();
});

When('I select available colour number {int}', async function (index) {
  await getProductVariantPage(this).selectAvailableColour(index);
});

Then('the selected {string} variant should be {string}', async function (kind, label) {
  await getProductVariantPage(this).expectSelectedVariant(kind.toLowerCase(), label);
});

Then('the selected size should be an available option', async function () {
  await getProductVariantPage(this).expectSelectedAvailableSize();
});

Then('the selected colour should match the chosen available option', async function () {
  await getProductVariantPage(this).expectSelectedAvailableColour();
});

Then('the Add to Cart and Buy Now controls should be visible', async function () {
  await getProductVariantPage(this).expectPurchaseControls();
});

When(
  'I look for an unavailable size in {string} search results',
  async function (searchTerm) {
    this.unavailableSizeFound = await getProductVariantPage(this).findUnavailableSize(searchTerm);
  }
);

Then('the unavailable size should be blocked from selection', async function () {
  if (!this.unavailableSizeFound) {
    return 'pending';
  }
  await getProductVariantPage(this).assertUnavailableSize();
});

When(
  'I validate the {string} colour and {string} size as {string}',
  async function (colour, size, availability) {
    await getProductVariantPage(this).validateDataDrivenVariant(colour, size, availability);
  }
);

Then('the colour and size should match the expected availability', async function () {
  await getProductVariantPage(this).expectDataDrivenVariant();
});

When('I switch to the available colour {string}', async function (colour) {
  await getProductVariantPage(this).switchToColour(colour);
});

Then('the displayed variant information should match the new colour', async function () {
  await getProductVariantPage(this).expectColourSwitch();
});
