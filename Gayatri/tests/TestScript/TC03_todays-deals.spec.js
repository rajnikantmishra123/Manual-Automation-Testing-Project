const { test } = require('@playwright/test');
const { BrowserSession, isChromeBrowser } = require('../BaseClass/BrowserSession');
const BasePage = require('../BaseClass/BasePage');
const TodaysDealsAction = require('../PageAction/TodaysDealsAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../../Utils/TestDataReader');

async function withTodaysDeals(testInfo, callback) {
  const browserName = testInfo.project.name;
  const scenarioFolder = 'Scenario_3_TodaysDeals';
  const session = new BrowserSession({
    browserName,
    videoSubDir: scenarioFolder,
    recordVideo: isChromeBrowser(browserName)
  });
  await session.start();
  const action = new TodaysDealsAction(session.page, session.context);
  let testFailed = false;
  try {
    const jsonData = readDataFromJson('test-data/amazon_test_data.json');
    await action.openTodaysDealsPage();
    await callback(action, jsonData.scenario3);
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

test.describe("TS_03 - Verify Today's Deals", () => {
  test("AMZ_M1_S3_TC01 - [Functional] Open Today's Deals tab", async ({}, testInfo) => {
    await withTodaysDeals(testInfo, async (action, data) => {
      await action.selectDealCategory(data.functionalFilter);
    });
  });

  test('AMZ_M1_S3_TC02 - [Dynamic] Switch between deal filter bubbles', async ({}, testInfo) => {
    await withTodaysDeals(testInfo, async (action, data) => {
      await action.switchBetweenDealFilters(data.dynamicFilters);
    });
  });

  test("AMZ_M1_S3_TC03 - [Static] Check static Today's Deals headings", async ({}, testInfo) => {
    await withTodaysDeals(testInfo, async (action) => {
      await action.verifyStaticDealsHeadings();
    });
  });

  test('AMZ_M1_S3_TC04 - [Data-Driven] Filter deals by categories from Excel & JSON', async ({}, testInfo) => {
    await withTodaysDeals(testInfo, async (action, data) => {
      const rows = await readRowsFromExcelSheet('test-data/amazon_test_data.xlsx', 'DealCategories');
      for (const row of rows) {
        await action.selectDealCategory(row.category, row.testId);
      }
      for (const item of data.dealCategories) {
        await action.selectDealCategory(item.category, item.testId);
      }
    });
  });

  test('AMZ_M1_S3_TC05 - [Negative] Search invalid deal keyword', async ({}, testInfo) => {
    await withTodaysDeals(testInfo, async (action, data) => {
      await action.searchInvalidDealKeyword(data.invalidDealSearch);
    });
  });
});
