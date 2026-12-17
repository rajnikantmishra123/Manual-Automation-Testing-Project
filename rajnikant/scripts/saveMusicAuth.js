const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const AUTH_FILE = path.join(
  __dirname,
  '..',
  process.env.MUSIC_AUTH_FILE || 'auth-music-state.json'
);

async function saveMusicAuth() {
  const browser = await chromium.launch({ headless: false, slowMo: 100 });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 }
  });
  const page = await context.newPage();

  console.log('Amazon Music sign-in window opening...');
  await page.goto('https://music.amazon.in/', {
    waitUntil: 'domcontentloaded',
    timeout: 30000
  });

  console.log(
    'Complete Amazon Music sign-in/passkey verification manually in the browser.'
  );
  console.log(
    'The script will wait up to 10 minutes and save the session after Amazon Music loads.'
  );

  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    const url = page.url();
    const body = await page.locator('body').innerText().catch(() => '');

    if (
      url.includes('music.amazon') &&
      !url.includes('/ap/signin') &&
      !/Sign in|Password|Passkey/i.test(body)
    ) {
      await context.storageState({ path: AUTH_FILE });
      console.log(`Amazon Music session saved to: ${AUTH_FILE}`);
      await browser.close();
      return;
    }

    await page.waitForTimeout(3000);
  }

  await page.screenshot({
    path: path.join(__dirname, '..', 'screenshots', 'music-login-gate.png')
  });
  console.log(
    'Timed out waiting for Amazon Music sign-in. The browser has been closed.'
  );
  await browser.close();
  process.exit(2);
}

saveMusicAuth().catch((error) => {
  console.error('Amazon Music login error:', error.message);
  process.exit(1);
});
