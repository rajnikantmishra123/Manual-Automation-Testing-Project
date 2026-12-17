const fs = require('fs');
const path = require('path');

const browser = process.env.CUCUMBER_BROWSER || 'chrome';
const extentReportDirectory = path.resolve(__dirname, 'reports', 'extent-report');
const extentRunId = `${new Date().toISOString().replace(/[-:.TZ]/g, '')}-${process.pid}`;

fs.mkdirSync(extentReportDirectory, { recursive: true });

module.exports = {
  default: {
    require: ['BDD/support/**/*.js', 'BDD/steps/**/*.js'],
    format: [
      'progress-bar',
      `html:reports/cucumber-report-${browser}-${extentRunId}.html`,
      `cucumber-js-extent:reports/extent-report/cucumber-${browser}-${extentRunId}.html`,
    ],
  },
};
