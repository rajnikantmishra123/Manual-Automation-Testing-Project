const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const AmazonPayActions = require('./PageAction/AmazonPayActions');
const ExtentReporter = require('../utils/extentReporter');

const authFile = path.resolve(__dirname, '../reports/auth-state.json');

test.describe('Amazon Pay Mobile Recharge', () => {
  test('AMZ_PAY_TC01 Verify Mobile Recharge option is accessible', async ({
    browser,
  }, testInfo) => {
    const contextOptions = fs.existsSync(authFile)
      ? { storageState: authFile }
      : {};
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    const amazonPay = new AmazonPayActions(page);

    try {
      await page.goto('https://www.amazon.in/', {
        waitUntil: 'domcontentloaded',
      });
      await amazonPay.navigateToAmazonPay();
      await amazonPay.clickMobileRecharge();
      await amazonPay.verifyMobileRechargePage();
    } catch (error) {
      await ExtentReporter.attachFailureScreenshot(page, testInfo);
      throw error;
    } finally {
      await context.close();
    }
  });

  test('AMZ_PAY_TC02 Verify mobile number field accepts a valid 10-digit mobile number', async ({
    browser,
  }, testInfo) => {
    const contextOptions = fs.existsSync(authFile)
      ? { storageState: authFile }
      : {};
    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();
    const amazonPay = new AmazonPayActions(page);

    try {
      await page.goto('https://www.amazon.in/', {
        waitUntil: 'domcontentloaded',
      });
      await amazonPay.navigateToAmazonPay();
      await amazonPay.clickMobileRecharge();
      await amazonPay.verifyMobileRechargePage();
      await amazonPay.enterMobileNumber('9876543210');
      await amazonPay.verifyMobileNumberAccepted('9876543210');
      await expect(page).toHaveURL(/mobile-prepaid/);
    } catch (error) {
      await ExtentReporter.attachFailureScreenshot(page, testInfo);
      throw error;
    } finally {
      await context.close();
    }
  });
});
