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
  await page.goto(ADDRESSES_URL, { waitUntil: 'domcontentloaded' });

  // Step 1: Enter email if sign-in page is shown
  const emailInput = page.locator('#ap_email, #ap_email_login').first();
  if (await emailInput.isVisible({ timeout: 10000 }).catch(() => false)) {
    console.log(`Entering email: ${email}`);
    await emailInput.fill(email);
    await page.locator('#continue input[type="submit"], input#continue, #continue').first().click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(1500);
  }

  // Check if Amazon gated before password (e.g. CAPTCHA / puzzle / verification)
  const currentUrlAfterEmail = page.url();
  if (
    currentUrlAfterEmail.includes('/ap/cvf') ||
    (await page.locator('#auth-captcha-image, [name="cvf_captcha_input"]').first().isVisible().catch(() => false))
  ) {
    console.log('BLOCKED_BY_VERIFICATION: Amazon requested CAPTCHA or verification after email.');
    await page.screenshot({ path: path.join(__dirname, '..', 'screenshots', 'login-gate.png') });
    await browser.close();
    process.exit(2);
  }

  // Step 2: Enter password
  const passwordInput = page.locator('#ap_password').first();
  if (await passwordInput.isVisible({ timeout: 10000 }).catch(() => false)) {
    console.log('Entering password...');
    await passwordInput.fill(password);
    await page.locator('#signInSubmit').first().click();
    await page.waitForLoadState('domcontentloaded');
    await page.waitForTimeout(3000);
  }

  const finalUrl = page.url();
  const bodyText = await page.locator('body').innerText().catch(() => '');

  // Check if Amazon asks for OTP / 2FA / CAPTCHA / Puzzle
  if (
    finalUrl.includes('/ap/mfa') ||
    finalUrl.includes('/ap/cvf') ||
    finalUrl.includes('/ap/signin') ||
    /enter otp|verification code|solve this puzzle|two-step verification|approve the notification/i.test(bodyText)
  ) {
    console.log(`BLOCKED_BY_VERIFICATION: Amazon requires manual verification/OTP/CAPTCHA at URL: ${finalUrl}`);
    await page.screenshot({ path: path.join(__dirname, '..', 'screenshots', 'login-gate.png') });
    await browser.close();
    process.exit(2);
  }

  // Verify Your Addresses loaded
  await page.goto(ADDRESSES_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#ya-myab-address-add-link', { timeout: 15000 });

  await context.storageState({ path: AUTH_FILE });
  console.log(`Signed-in session saved successfully to: ${AUTH_FILE}`);
  await browser.close();
}

saveAuth().catch((err) => {
  console.error('Login script error:', err.message);
  process.exit(1);
});
