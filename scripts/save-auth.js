const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { loadEnvFile } = require('../utils/helpers');

// Amazon sign-in URL provided by the user
const SIGN_IN_URL =
  'https://www.amazon.in/gp/homepage.html?_encoding=UTF8&ref_=navm_em_signin&action=sign-out&path=%2Fgp%2Fhomepage.html%3F_encoding%3DUTF8%26ref_%3Dnavm_em_signin&signIn=1&useRedirectOnSuccess=1&ref_=nav_em_signout_0_1_1_38';

const AUTH_FILE = path.join(__dirname, '..', 'auth-state.json');
const ENV_FILE = path.join(__dirname, '..', '.env');

async function saveAuthSession() {
  const env = loadEnvFile(ENV_FILE);
  const email = process.env.AMAZON_EMAIL || env.AMAZON_EMAIL;
  const password = process.env.AMAZON_PASSWORD || env.AMAZON_PASSWORD;

  console.log('Opening Chrome for Amazon.in sign-in...');
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: false,
    slowMo: 200,
  });

  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();

  try {
    await page.goto(SIGN_IN_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });

    if (email) {
      const emailInput = page.locator('#ap_email_login, #ap_email, input[name="email"]').first();
      if (await emailInput.isVisible({ timeout: 10000 }).catch(() => false)) {
        await emailInput.fill(email);
        await page.locator('input#continue, span#continue input, button[type="submit"]').first().click();
        await page.waitForTimeout(1500);
      }
    }

    if (password) {
      const passwordInput = page.locator('#ap_password, input[name="password"]').first();
      if (await passwordInput.isVisible({ timeout: 10000 }).catch(() => false)) {
        await passwordInput.fill(password);
        const rememberMe = page.locator('input[name="rememberMe"]').first();
        if (await rememberMe.isVisible({ timeout: 1500 }).catch(() => false)) {
          await rememberMe.check().catch(() => {});
        }
        await page.locator('#signInSubmit, input#signInSubmit').first().click();
        await page.waitForTimeout(2000);
      }
    }

    // Check if Amazon prompted for OTP / 2FA / CAPTCHA (user must complete this manually if shown)
    const bodyText = await page.locator('body').innerText().catch(() => '');
    if (/otp|one time password|verify|captcha|puzzle|characters you see/i.test(bodyText)) {
      console.log('Amazon asked for OTP / verification in Chrome. Please complete it in the browser window...');
    }

    await page.waitForFunction(
      () => {
        const onAmazon =
          window.location.hostname.includes('amazon.in') &&
          !window.location.pathname.startsWith('/ap/');
        const el = document.querySelector('#nav-link-accountList-nav-line-1');
        const text = el ? el.textContent.trim() : '';
        return onAmazon && text.length > 0 && !/sign in/i.test(text);
      },
      null,
      { timeout: 180000 }
    );

    const greeting = (
      await page.locator('#nav-link-accountList-nav-line-1').innerText().catch(() => '')
    ).trim();

    await context.storageState({ path: AUTH_FILE });
    console.log(`Signed in (${greeting}). Session saved to auth-state.json!`);
  } catch (err) {
    fs.mkdirSync(path.join(__dirname, '..', 'reports', 'screenshots'), { recursive: true });
    await page.screenshot({ path: path.join(__dirname, '..', 'reports', 'screenshots', 'auth-debug.png') }).catch(() => {});
    throw err;
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
  }
}

saveAuthSession().catch((err) => {
  console.error('Could not save login session:', err.message);
  process.exit(1);
});
