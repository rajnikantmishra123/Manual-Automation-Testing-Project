const { Given, When, Then } = require('@cucumber/cucumber');
const assert = require('node:assert/strict');
const { readJsonData, readExcelData } = require('../utils/dataReader');

// TC_01 [Static] 
Given('I open the Amazon homepage', async function () {
  await this.cartActions.openHomepage();
});

Then('the homepage should load completely with all main sections visible', async function () {
  const ui = await this.cartActions.verifyHomepageLoaded();
  const signedIn = ui.greeting.length > 0 && !/sign in/i.test(ui.greeting);
  this.scenarioNote = signedIn ? ui.greeting : 'Guest mode';

  assert.equal(ui.logoVisible, true, 'Amazon logo should be visible');
  assert.equal(ui.searchVisible, true, 'Search bar should be visible');
  assert.equal(ui.navVisible, true, 'Navigation menu should be visible');
  assert.equal(ui.cartVisible, true, 'Cart icon should be visible');
});


// TC_02 [Positive] 
Given('I start with an empty shopping cart', async function () {
  await this.cartActions.goToCart();
  await this.cartActions.clearCart();
  const count = await this.cartActions.getCartCount();
  assert.equal(count, 0, 'Shopping cart should be empty');
});

When('I search for {string} and add it to the cart', async function (productName) {
  await this.cartActions.searchAndAddToCart(productName);
});

When('I open the shopping cart page', async function () {
  await this.cartActions.goToCart();
});

Then('the product should be added to the cart', async function () {
  const count = await this.cartActions.getCartCount();
  assert.ok(count >= 1, `Expected at least 1 item in cart, got ${count}`);
});


// TC_03 [Dynamic] 
Then('all selected products should appear in the cart', async function () {
  const rows = await this.cartActions.getCartRowCount();
  const subtotal = await this.cartActions.getSubtotal();
  this.scenarioNote = `${rows} products in cart, Subtotal: ₹${subtotal}`;
  assert.ok(rows >= 2, `Expected at least 2 products in cart, found ${rows}`);
  assert.ok(subtotal > 0, `Expected subtotal > 0, got ${subtotal}`);
});


// TC_04 [Dynamic] 
Given('my shopping cart has products ready', async function () {
  await this.cartActions.goToCart();
  const count = await this.cartActions.getCartCount();
  if (count === 0) {
    await this.cartActions.searchAndAddToCart('earphones');
    await this.cartActions.goToCart();
  }
});

// TC_05 [Negative]
Given('my shopping cart is empty', async function () {
  await this.cartActions.goToCart();
  await this.cartActions.clearCart();
  const count = await this.cartActions.getCartCount();
  assert.equal(count, 0, 'Shopping cart should be empty');
});

When('I remove all products from the cart', async function () {
  await this.cartActions.clearCart();
});

Then('the shopping cart should be empty and subtotal should be 0', async function () {
  const count = await this.cartActions.getCartCount();
  const subtotal = await this.cartActions.getSubtotal();
  assert.equal(count, 0, `Expected cart count to be 0, found ${count}`);
  assert.equal(subtotal, 0, `Expected subtotal to be 0 for an empty cart, got ₹${subtotal}`);
});

When('I attempt to proceed to checkout with an empty cart', async function () {
  this.checkoutResult = await this.cartActions.clickProceedToBuyAndCheckWarning();
});

Then('a caution warning should appear', async function () {
  this.scenarioNote = this.checkoutResult.warningText || 'Stayed on Cart';
  assert.equal(
    this.checkoutResult.warningVisible,
    true,
    'Expected warning asking user to select at least one item'
  );
});

Then('checkout should not proceed', async function () {
  assert.equal(
    this.checkoutResult.stayedOnCart,
    true,
    'Checkout must not proceed when no item is selected'
  );
});


// TC_06 [Positive]
When('I add a product back to the cart', async function () {
  await this.cartActions.searchAndAddToCart('earphones');
  await this.cartActions.goToCart();
});

Then('the cart subtotal should update back above 0', async function () {
  const subtotal = await this.cartActions.getSubtotal();
  this.scenarioNote = `Restored Subtotal: ₹${subtotal}`;
  assert.ok(subtotal > 0, `Expected subtotal > 0 after adding a product, got ₹${subtotal}`);
});


// TC_07 [Parameterized] 
When('I note the current cart count and subtotal', async function () {
  this.previousCount = await this.cartActions.getCartCount();
  this.previousSubtotal = await this.cartActions.getSubtotal();
});

When('I increase each product quantity {int} time', async function (times) {
  for (let i = 0; i < times; i++) {
    await this.cartActions.increaseEachProductQuantityByOne();
  }
});

Then('the cart quantity and subtotal should increase', async function () {
  const newCount = await this.cartActions.getCartCount();
  const newSubtotal = await this.cartActions.getSubtotal();
  this.scenarioNote = `Qty ${this.previousCount}->${newCount} | ₹${this.previousSubtotal}->₹${newSubtotal}`;

  assert.ok(
    newCount > this.previousCount,
    `Expected cart count to increase from ${this.previousCount}, got ${newCount}`
  );
  assert.ok(
    newSubtotal > this.previousSubtotal,
    `Expected subtotal to increase from ₹${this.previousSubtotal}, got ₹${newSubtotal}`
  );
});


// TC_08 [Data-Driven]
async function addAndRemoveProductsFromRows(world, products, sourceLabel) {
  for (const item of products) {
    await world.cartActions.searchAndAddToCart(item.productName);
    await world.cartActions.goToCart();

    const countAfterAdd = await world.cartActions.getCartCount();
    assert.ok(
      countAfterAdd >= Number(item.expectedAfterAdd),
      `${sourceLabel} (${item.productName}): expected count >= ${item.expectedAfterAdd}, got ${countAfterAdd}`
    );

    await world.cartActions.clearCart();
    const countAfterRemove = await world.cartActions.getCartCount();
    assert.equal(
      countAfterRemove,
      Number(item.expectedAfterRemove),
      `${sourceLabel}: expected empty cart after remove`
    );
  }
  world.scenarioNote = `${sourceLabel} rows tested: ${products.length}`;
}

When(
  'I add and remove products from JSON file {string}',
  { timeout: 300 * 1000 },
  async function (filePath) {
    const products = readJsonData(filePath);
    await addAndRemoveProductsFromRows(this, products, 'JSON');
  }
);

When(
  'I add and remove products from Excel file {string}',
  { timeout: 300 * 1000 },
  async function (filePath) {
    const products = readExcelData(filePath);
    await addAndRemoveProductsFromRows(this, products, 'Excel');
  }
);

When(
  'I add and remove products from Excel file {string} sheet {string}',
  { timeout: 300 * 1000 },
  async function (filePath, sheetName) {
    const products = readExcelData(filePath, sheetName);
    await addAndRemoveProductsFromRows(this, products, 'Excel');
  }
);

Then('the shopping cart should be empty at the end', async function () {
  const count = await this.cartActions.getCartCount();
  assert.equal(count, 0, 'Cart should be empty after external data test');
});
