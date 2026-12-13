const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();

  console.log("Navigating to Amazon Flights...");
  await page.goto('https://www.amazon.in/flights');

  // PAUSE: If it asks for login, you have 60 seconds to do it manually.
  console.log("Waiting 60 seconds for login/OTP if needed...");
  await page.waitForTimeout(60000);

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
  }

  await page.waitForTimeout(10000); // Keep browser open so you can see the result
  await browser.close();
})();