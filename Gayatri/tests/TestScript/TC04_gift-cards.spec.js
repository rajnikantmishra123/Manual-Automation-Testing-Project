const { test } = require('@playwright/test');
const { BrowserSession, isChromeBrowser } = require('../BaseClass/BrowserSession');
const BasePage = require('../BaseClass/BasePage');
const GiftCardsAction = require('../PageAction/GiftCardsAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../../Utils/TestDataReader');

async function withGiftCards(testInfo, callback) {
  const browserName = testInfo.project.name;
  const scenarioFolder = 'Scenario_4_GiftCards';
  const session = new BrowserSession({
    browserName,
    videoSubDir: scenarioFolder,
    recordVideo: isChromeBrowser(browserName)
  });
  await session.start();
  const action = new GiftCardsAction(session.page, session.context);
  let testFailed = false;
  try {
    const jsonData = readDataFromJson('test-data/amazon_test_data.json');
    await action.openGiftCardsStore();
    await callback(action, jsonData.scenario4);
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

test.describe('TS_04 - Verify Gift Cards', () => {
  test('AMZ_M1_S4_TC01 - [Functional] Open Gift Cards store and product page', async ({}, testInfo) => {
    await withGiftCards(testInfo, async (action, data) => {
      await action.openGiftCardProductPage(data.giftCardUrl);
    });
  });

  test('AMZ_M1_S4_TC02 - [Dynamic] Switch Gift Card design and amount dynamically', async ({}, testInfo) => {
    await withGiftCards(testInfo, async (action) => {
      await action.switchDesignAndAmountDynamically();
    });
  });

  test('AMZ_M1_S4_TC03 - [Static] Check static Gift Cards headings', async ({}, testInfo) => {
    await withGiftCards(testInfo, async (action) => {
      await action.verifyStaticGiftCardStoreHeadings();
    });
  });

  test('AMZ_M1_S4_TC04 - [Data-Driven] Select Gift Card amounts from Excel & JSON', async ({}, testInfo) => {
    await withGiftCards(testInfo, async (action, data) => {
      const rows = await readRowsFromExcelSheet('test-data/amazon_test_data.xlsx', 'GiftCardAmounts');
      for (const row of rows) {
        await action.selectGiftCardAmount(row.amount, row.pickerIndex);
      }
      for (const item of data.giftCardAmounts) {
        await action.selectGiftCardAmount(item.amount, item.pickerIndex);
      }
    });
  });

  test('AMZ_M1_S4_TC05 - [Negative] Submit Gift Card without required image', async ({}, testInfo) => {
    await withGiftCards(testInfo, async (action) => {
      await action.submitGiftCardWithoutRequiredImage();
    });
  });
});
