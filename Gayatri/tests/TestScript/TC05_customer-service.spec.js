const { test } = require('@playwright/test');
const { BrowserSession, isChromeBrowser } = require('../BaseClass/BrowserSession');
const BasePage = require('../BaseClass/BasePage');
const CustomerServiceAction = require('../PageAction/CustomerServiceAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../../Utils/TestDataReader');

async function withCustomerService(testInfo, callback) {
  const browserName = testInfo.project.name;
  const scenarioFolder = 'Scenario_5_CustomerService';
  const session = new BrowserSession({
    browserName,
    videoSubDir: scenarioFolder,
    recordVideo: isChromeBrowser(browserName)
  });
  await session.start();
  const action = new CustomerServiceAction(session.page, session.context);
  let testFailed = false;
  try {
    const jsonData = readDataFromJson('test-data/amazon_test_data.json');
    await action.openCustomerServiceFromHeader();
    await callback(action, jsonData.scenario5);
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

test.describe('TS_05 - Verify Customer Service', () => {
  test('AMZ_M1_S5_TC01 - [Functional] Open Customer Service tab', async ({}, testInfo) => {
    await withCustomerService(testInfo, async (action) => {
      await action.ensureOnCustomerServiceHub();
    });
  });

  test('AMZ_M1_S5_TC02 - [Dynamic] Switch between Help topic tabs', async ({}, testInfo) => {
    await withCustomerService(testInfo, async (action, data) => {
      await action.switchHelpTopicTabs(data.dynamicTabs);
    });
  });

  test('AMZ_M1_S5_TC03 - [Static] Check static Customer Service headings', async ({}, testInfo) => {
    await withCustomerService(testInfo, async (action) => {
      await action.verifyStaticCustomerServiceLabels();
    });
  });

  test('AMZ_M1_S5_TC04 - [Data-Driven] Search Help topics from Excel & JSON', async ({}, testInfo) => {
    await withCustomerService(testInfo, async (action, data) => {
      const rows = await readRowsFromExcelSheet('test-data/amazon_test_data.xlsx', 'HelpTopics');
      for (const row of rows) {
        await action.searchHelpTopic(row.topic);
      }
      for (const item of data.helpTopics) {
        await action.searchHelpTopic(item.topic);
      }
    });
  });

  test('AMZ_M1_S5_TC05 - [Negative] Search invalid Help query', async ({}, testInfo) => {
    await withCustomerService(testInfo, async (action, data) => {
      await action.searchInvalidHelpQuery(data.invalidHelpQuery);
    });
  });
});
