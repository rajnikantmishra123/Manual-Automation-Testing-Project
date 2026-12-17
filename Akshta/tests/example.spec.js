const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const AmazonFlightsActions = require('./PageAction/AmazonFlightsActions');
const loadTestData = require('./BaseClass/testData');
const ExtentReporter = require('../utils/extentReporter');

const authFile = path.resolve(__dirname, '../reports/auth-state.json');
const artifactDir = path.resolve(__dirname, '../screenshots/TC01');
const startScreenshot = path.join(artifactDir, 'scenario-start.png');
const afterSearchScreenshot = path.join(artifactDir, 'after-search-click.png');
const flightResultsScreenshot = path.join(artifactDir, 'flight-results.png');
const afterWidgetReloadScreenshot = path.join(artifactDir, 'after-widget-reload.png');
const negativeValidationScreenshot = path.join(artifactDir, 'negative-validation.png');
const endScreenshot = path.join(artifactDir, 'scenario-end.png');
const screenRecording = path.join(artifactDir, 'screen-recording.webm');
const videoTempDir = path.join(artifactDir, 'video-temp');

test.describe('Amazon Flights POM Verification', () => {
test('Verify Amazon Flights dynamic controls and same-city negative validation', async ({ browser }, testInfo) => {
    const excelFile = process.env.EXCEL_DATA_FILE;
    if (!excelFile) {
      throw new Error(
        'Set EXCEL_DATA_FILE to a relative or absolute Excel file path before running this test'
      );
    }

    const testData = loadTestData(excelFile);
    fs.mkdirSync(artifactDir, { recursive: true });

    const contextOptions = fs.existsSync(authFile) ? { storageState: authFile } : {};
    contextOptions.recordVideo = {
      dir: videoTempDir,
      size: { width: 1366, height: 900 },
    };

    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    const video = page.video();

    try {
      const flights = new AmazonFlightsActions(page);
      flights.setTestData(testData);
      await flights.openAmazonHomeAndEnsureLogin();
      await flights.navigateToFlights();
      await flights.verifySearchWidgetLoaded();
      await page.screenshot({ path: startScreenshot, fullPage: false });

      // Positive: Select From & To and Swap
      await flights.selectFromAirport(testData.fromAirport.code);
      await flights.selectToAirport(testData.toAirport.code);
      await flights.clickSwapButton();
      expect(await flights.getFromText()).toContain(testData.toAirport.code);
      expect(await flights.getToText()).toContain(testData.fromAirport.code);

      // Positive: Round Trip & One Way toggle
      await flights.selectRoundTrip();
      await flights.verifyReturnDateActive();
      await flights.selectOneWay();
      await flights.verifyReturnDateDisabled();

      // Positive: Travellers & Cabin
      await flights.selectTravellersAndCabin(testData.travellers.adults, testData.travellers.cabinClass);
      expect(await flights.getTravellersSummary()).toContain(testData.travellers.expectedSummary);

      // Positive: Search two different cities and verify flight results load.
      await flights.clickSearchButton();
      expect(page.url()).toContain('/flights/search/');
      await page.screenshot({ path: afterSearchScreenshot, fullPage: false });
      await flights.verifyFlightResultsLoaded();
      await page.screenshot({ path: flightResultsScreenshot, fullPage: false });

      // Return to the search widget before running the unchanged negative case.
      await flights.navigateToFlights(true);
      await page.screenshot({ path: afterWidgetReloadScreenshot, fullPage: false });

      // Negative: Same city search validation
      await flights.selectFromAirport(testData.negativeSameCity.code);
      await flights.selectToAirport(testData.negativeSameCity.code);
      await flights.clickSearchButton();
      await flights.verifySameCityValidationError(testData.negativeSameCity.expectedError);
      await page.screenshot({ path: negativeValidationScreenshot, fullPage: false });

      await page.screenshot({ path: endScreenshot, fullPage: false });
    } catch (error) {
      await ExtentReporter.attachFailureScreenshot(page, testInfo);
      throw error;
    } finally {
      await context.close();
      if (video) {
        await video.saveAs(screenRecording);
        await video.delete();
      }
    }
  });
});
