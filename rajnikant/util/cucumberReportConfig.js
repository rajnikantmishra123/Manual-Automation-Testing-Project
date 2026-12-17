const fs = require('fs');
const path = require('path');
const { getExtentFormatter } = require('./extentReport');

const PROJECT_ROOT = path.join(__dirname, '..');

function getCucumberFormatters(suiteName) {
  const reportDir =
    process.env.CUCUMBER_REPORT_DIR ||
    path.join(
      PROJECT_ROOT,
      'reports',
      `${suiteName}-${process.env.BROWSER || 'chromium'}-${Date.now()}-${process.pid}`
    );
  fs.mkdirSync(reportDir, { recursive: true });

  const formatters = [
    'progress-bar',
    `json:"${path.join(reportDir, `${suiteName}.json`)}"`
  ];
  const extentFormatter = getExtentFormatter();

  if (extentFormatter) {
    formatters.push(extentFormatter);
  }

  if (!process.env.CUCUMBER_REPORT_DIR) {
    formatters.push(`html:"${path.join(reportDir, `${suiteName}.html`)}"`);
  }

  return formatters;
}

module.exports = { getCucumberFormatters };
