const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Load .env variables (Node 24 built-in)
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const ADDRESSES_URL = 'https://www.amazon.in/a/addresses';
const AUTH_FILE = path.join(__dirname, '..', process.env.AUTH_FILE || 'auth-state.json');

/**
 * Signs into Amazon using AMAZON_EMAIL and AMAZON_PASSWORD from .env
 * and saves the authenticated session into auth-state.json.
 * If Amazon requests OTP or CAPTCHA, stops and informs the user.
 */
async function saveAuth() {
  const email = process.env.AMAZON_EMAIL;
  const password = process.env.AMAZON_PASSWORD;

  if (!email || !password) {
    throw new Error('AMAZON_EMAIL or AMAZON_PASSWORD is missing in .env');
  }

  const browser = await chromium.launch({ headless: false, slowMo: 150 });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  console.log('Opening Amazon Your Addresses (will redirect to Sign-In)...');
  await page.goto(ADDRESSES_URL, { waitUntil: 'domcontentloaded', timeout: 30000 });

  let credentialsSubmitted = false;
  const deadline = Date.now() + 10 * 60 * 1000;

  while (Date.now() < deadline) {
    if (page.url().includes('/a/addresses') && await page.locator('#ya-myab-address-add-link').isVisible().catch(() => false)) {
      await context.storageState({ path: AUTH_FILE });
      console.log(`Signed-in session saved successfully to: ${AUTH_FILE}`);
      await browser.close();
      return;
    }

    const emailInput = page.locator('#ap_email, #ap_email_login').first();
    if (!credentialsSubmitted && await emailInput.isVisible({ timeout: 1000 }).catch(() => false)) {
      await emailInput.fill(email);
      await page.locator('#continue input[type="submit"], input#continue, #continue').first().click();
      await page.waitForTimeout(1500);
    }

    const passwordInput = page.locator('#ap_password').first();
    if (!credentialsSubmitted && await passwordInput.isVisible({ timeout: 1000 }).catch(() => false)) {
      console.log('Password entered automatically. Complete any Passkey, OTP or CAPTCHA prompt manually.');
      await passwordInput.fill(password);
      await page.locator('#signInSubmit').first().click();
      credentialsSubmitted = true;
      await page.waitForTimeout(3000);
    } else if (page.url().includes('/ap/') && (await page.locator('body').innerText().catch(() => '')).match(/passkey|otp|verification|captcha|puzzle|approve/i)) {
      console.log('Amazon verification is open. Complete the Passkey, OTP or CAPTCHA in the browser.');
    }

    await page.waitForTimeout(3000);
  }

  await page.screenshot({ path: path.join(__dirname, '..', 'screenshots', 'login-gate.png') });
  await browser.close();
  throw new Error('Timed out waiting for successful Amazon login. Complete verification and try again.');
}

saveAuth().catch((err) => {
  console.error('Login script error:', err.message);
  process.exit(1);
});
