const { test } = require('@playwright/test');
const { BrowserSession, isChromeBrowser } = require('../BaseClass/BrowserSession');
const BasePage = require('../BaseClass/BasePage');
const MyProfileAction = require('../PageAction/MyProfileAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../../Utils/TestDataReader');

async function withLoggedInProfile(testInfo, callback) {
  const browserName = testInfo.project.name;
  const scenarioFolder = 'Scenario_2_MyProfile';
  const session = new BrowserSession({
    browserName,
    videoSubDir: scenarioFolder,
    recordVideo: isChromeBrowser(browserName)
  });
  await session.start();
  const action = new MyProfileAction(session.page, session.context);
  let testFailed = false;
  try {
    const jsonData = readDataFromJson('test-data/amazon_test_data.json');
    await action.openMyProfilePage();
    await callback(action, jsonData.scenario2);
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

test.describe('TS_02 - Verify My Profile & Browsing History', () => {
  test('AMZ_M1_S2_TC01 - [Functional] Open My Profile and Browsing History', async ({}, testInfo) => {
    await withLoggedInProfile(testInfo, async (action) => {
      await action.openBrowsingHistoryFromProfile();
    });
  });

  test('AMZ_M1_S2_TC02 - [Dynamic] Switch profile preference sections dynamically', async ({}, testInfo) => {
    await withLoggedInProfile(testInfo, async (action, data) => {
      await action.switchBetweenProfileSections(data.dynamicSections);
    });
  });

  test('AMZ_M1_S2_TC03 - [Static] Check static My Profile headings', async ({}, testInfo) => {
    await withLoggedInProfile(testInfo, async (action) => {
      await action.verifyStaticProfileHeadings();
    });
  });

  test('AMZ_M1_S2_TC04 - [Data-Driven] Verify profile sections from Excel & JSON', async ({}, testInfo) => {
    await withLoggedInProfile(testInfo, async (action, data) => {
      const rows = await readRowsFromExcelSheet('test-data/amazon_test_data.xlsx', 'ProfileSections');
      for (const row of rows) {
        await action.expandProfileSection(row.sectionName);
      }
      for (const item of data.profileSections) {
        await action.expandProfileSection(item.sectionName);
      }
    });
  });

  test('AMZ_M1_S2_TC05 - [Negative] Open unsupported profile route', async ({}, testInfo) => {
    await withLoggedInProfile(testInfo, async (action, data) => {
      await action.verifyInvalidProfileRouteFallback(data.invalidProfileUrl);
    });
  });
});
