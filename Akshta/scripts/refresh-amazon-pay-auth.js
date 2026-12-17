const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { waitForAuthenticatedAmazonUrl } = require('./amazon-auth');

const authFile = path.resolve(
  __dirname,
  '..',
  'reports',
  'auth-state.json'
);
const mobileRechargeUrl =
  'https://www.amazon.in/apay/landing/mobile-prepaid';
const flightsUrl = 'https://www.amazon.in/flights';

async function ensureUrlAuthenticated(page, url, pathPattern, label) {
  await page.goto(url, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await waitForAuthenticatedAmazonUrl(page, pathPattern, label);
}

async function main() {
  const browser = await chromium.launch({ headless: false });
  const contextOptions = {};

  if (fs.existsSync(authFile)) {
    contextOptions.storageState = authFile;
  }

  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();

  try {
    await ensureUrlAuthenticated(
      page,
      mobileRechargeUrl,
      /\/apay\/landing\/mobile-prepaid\/?$/,
      'Amazon Pay Mobile Recharge'
    );
    await ensureUrlAuthenticated(
      page,
      flightsUrl,
      /\/flights\/?$/,
      'Amazon Flights'
    );

    fs.mkdirSync(path.dirname(authFile), { recursive: true });
    await context.storageState({ path: authFile });
    console.log(`Amazon session saved to ${authFile}`);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
