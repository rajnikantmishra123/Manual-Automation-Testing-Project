const { test } = require('@playwright/test');
const { BrowserSession, isChromeBrowser } = require('../BaseClass/BrowserSession');
const BasePage = require('../BaseClass/BasePage');
const ProductDetailsAction = require('../PageAction/ProductDetailsAction');
const {
  readPincodesFromExcel,
  readDataFromJson
} = require('../../Utils/TestDataReader');

/**
 * Starts a logged-in Amazon session on the active Playwright project browser,
 * opens the target product page, captures screenshots, and records video.
 */
async function withOpenedProduct(testInfo, callback) {
  const browserName = testInfo.project.name;
  const scenarioFolder = 'Scenario_1_ProductDetails';
  const session = new BrowserSession({
    browserName,
    videoSubDir: scenarioFolder,
    recordVideo: isChromeBrowser(browserName)
  });
  await session.start();
  const action = new ProductDetailsAction(session.page, session.context);
  let testFailed = false;
  try {
    const jsonData = readDataFromJson('test-data/amazon_test_data.json');
    await action.openAmazonHomeAndVerifyLogin();
    await action.searchProduct(jsonData.product);
    await action.openProductFromSearchResults();
    await action.verifyProductPageWithAddToCart();
    await callback(action, jsonData);
  } catch (err) {
    testFailed = true;
    throw err;
  } finally {
    await BasePage.finalizeScenarioTest({
      session,
      action,
      scenarioFolder,
      testInfo,
      testFailed
    });
  }
}

test.describe('TS_01 - Verify Product Details Page (PDP)', () => {
  test('AMZ_M1_S1_TC01 - [Functional] Open a product page', async ({}, testInfo) => {
    await withOpenedProduct(testInfo, async (action) => {
      await action.verifyProductPageWithAddToCart();
    });
  });

  test('AMZ_M1_S1_TC02 - [Dynamic] Switch product color/size variant', async ({}, testInfo) => {
    await withOpenedProduct(testInfo, async (action, jsonData) => {
      await action.switchVariant(jsonData.preferredVariant);
    });
  });

  test('AMZ_M1_S1_TC03 - [Static] Check static headings on product page', async ({}, testInfo) => {
    await withOpenedProduct(testInfo, async (action) => {
      await action.verifyStaticProductHeadings();
    });
  });

  test('AMZ_M1_S1_TC04 - [Data-Driven] Check delivery with valid pincodes from Excel & JSON', async ({}, testInfo) => {
    await withOpenedProduct(testInfo, async (action, jsonData) => {
      const excelPincodes = await readPincodesFromExcel('test-data/amazon_test_data.xlsx');
      for (const row of excelPincodes) {
        await action.checkValidDeliveryPincode(row.pincode);
      }
      for (const row of jsonData.validPincodes) {
        await action.checkValidDeliveryPincode(row.pincode);
      }
    });
  });

  test('AMZ_M1_S1_TC05 - [Negative] Enter invalid pincode and verify error', async ({}, testInfo) => {
    await withOpenedProduct(testInfo, async (action, jsonData) => {
      await action.checkInvalidDeliveryPincode(jsonData.invalidPincode);
    });
  });
});
