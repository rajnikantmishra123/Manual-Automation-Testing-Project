const fs = require('fs');
const path = require('path');

/**
 * Save a Playwright screenshot into the screenshots/ folder.
 */
async function saveScreenshot(page, name) {
  const dir = path.join(__dirname, '..', 'screenshots');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = path.join(dir, `${safeName}.png`);
  await page.screenshot({ path: filePath, fullPage: true });
  return filePath;
}

/**
 * Log a clean step status message ([PASS] / [FAIL] / [INFO]) in console.
 */
function logStatus(tag, message) {
  console.log(`[${tag}] ${message}`);
}

module.exports = { saveScreenshot, logStatus };
