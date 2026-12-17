const fs = require('node:fs');
const path = require('node:path');

/**
 * Converts a formatted price string like "₹1,299.00" into a number (1299).
 */
function parsePrice(rawText) {
  if (!rawText) return 0;
  const cleaned = String(rawText).replace(/[^0-9.]/g, '');
  return Number.parseFloat(cleaned) || 0;
}

/**
 * Loads KEY=VALUE pairs from a .env file into a plain object.
 */
function loadEnvFile(envFilePath) {
  if (!fs.existsSync(envFilePath)) return {};
  const lines = fs.readFileSync(envFilePath, 'utf8').split(/\r?\n/);
  const env = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      env[trimmed.slice(0, eqIndex).trim()] = trimmed.slice(eqIndex + 1).trim();
    }
  }
  return env;
}

/**
 * Saves a failure screenshot for a scenario and returns its PNG buffer.
 */
async function saveFailureScreenshot(page, scenarioName, screenshotDir) {
  if (!page || page.isClosed()) return null;
  const safeName = scenarioName.replace(/[^a-z0-9]/gi, '_').slice(0, 40);
  const filePath = path.join(screenshotDir, `${safeName}.png`);
  return await page.screenshot({ path: filePath }).catch(() => null);
}

/**
 * Log a clean step status message ([PASS] / [FAIL] / [INFO]) in console.
 */
function logStatus(tag, message) {
  console.log(`[${tag}] ${message}`);
}

module.exports = {
  parsePrice,
  loadEnvFile,
  saveFailureScreenshot,
  logStatus,
};
