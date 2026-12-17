const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

(async () => {
  const artifactDir = path.resolve(
    __dirname,
    'screenshots',
    'exact-test'
  );
  const videoTempDir = path.join(artifactDir, 'video-temp');
  const screenRecording = path.join(
    artifactDir,
    'screen-recording.webm'
  );
  const startScreenshot = path.join(
    artifactDir,
    'scenario-start.png'
  );
  const endScreenshot = path.join(artifactDir, 'scenario-end.png');
  const failureScreenshot = path.join(
    artifactDir,
    'scenario-failure.png'
  );

  fs.mkdirSync(artifactDir, { recursive: true });

  let browser;
  let context;
  let page;
  let video;

  try {
    browser = await chromium.launch({
      headless: false,
      slowMo: 100,
    });
    context = await browser.newContext({
      viewport: null,
      recordVideo: {
        dir: videoTempDir,
        size: { width: 1366, height: 900 },
      },
    });
    page = await context.newPage();
    video = page.video();

    console.log("Navigating to Amazon Flights...");
    await page.goto('https://www.amazon.in/flights');

    // PAUSE: If it asks for login, you have 60 seconds to do it manually.
    console.log("Waiting 60 seconds for login/OTP if needed...");
    await page.waitForTimeout(60000);
    await page.screenshot({
      path: startScreenshot,
      fullPage: true,
    });

    try {
      console.log("Clicking From input...");
      await page.getByRole('textbox', { name: 'Select Airport' }).first().click();
      await page.waitForTimeout(1000);

      console.log("Typing DEL...");
      await page.keyboard.type('DEL', { delay: 200 });
      await page.waitForTimeout(2500); // Wait for dropdown

      console.log("Clicking DEL New Delhi...");
      await page.locator('div').filter({ hasText: /^DELNew Delhi$/ }).nth(3).click();
      await page.waitForTimeout(1000);

      console.log("Clicking To input...");
      await page.getByRole('textbox', { name: 'Select Airport' }).nth(1).click();
      await page.waitForTimeout(1000);

      console.log("Typing BOM...");
      await page.keyboard.type('BOM', { delay: 200 });
      await page.waitForTimeout(2500);

      console.log("Clicking BOM Mumbai...");
      await page.locator('div').filter({ hasText: /^BOMMumbai$/ }).nth(2).click();

      console.log("✅ SUCCESS! Both cities selected.");
    } catch (err) {
      console.error("❌ FAILED:", err.message);
      await page.screenshot({
        path: failureScreenshot,
        fullPage: true,
      });
    }

    await page.waitForTimeout(10000); // Keep browser open so you can see the result
    await page.screenshot({
      path: endScreenshot,
      fullPage: true,
    });
  } catch (error) {
    if (page && !page.isClosed()) {
      await page.screenshot({
        path: failureScreenshot,
        fullPage: true,
      });
    }
    throw error;
  } finally {
    try {
      if (context) {
        await context.close();
      }
    } finally {
      try {
        if (video) {
          await video.saveAs(screenRecording);
          await video.delete();
        }
      } finally {
        if (browser) {
          await browser.close();
        }
      }
    }
  }
})();