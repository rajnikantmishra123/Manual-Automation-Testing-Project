const reportSuffix = process.env.CUCUMBER_REPORT_SUFFIX;

module.exports = {
  default: {
    paths: ['features/**/*.feature'],
    require: ['hooks/**/*.js', 'stepDefinitions/**/*.js'],
    format: ['summary', './utils/htmlReportFormatter.js'],
    formatOptions: {
      htmlReportDir: 'reports',
      htmlReportPrefix: reportSuffix ? `test-execution-report-${reportSuffix}` : 'test-execution-report',
      htmlReportTitle: 'Amazon Automation Test Execution Report',
    },
  },
};

// ---- Bushra profiles: run only Bushra's feature files ----
const bushraFeatures = {
  bushra: [
    'features/clearance-store.feature',
    'features/audible.feature',
    'features/womens-clothing.feature',
    'features/shopping-cart.feature',
    'features/handloom-handicrafts.feature',
  ],
  clearance: ['features/clearance-store.feature'],
  audible: ['features/audible.feature'],
  womens: ['features/womens-clothing.feature'],
  cart: ['features/shopping-cart.feature'],
  handloom: ['features/handloom-handicrafts.feature'],
};

for (const [name, paths] of Object.entries(bushraFeatures)) {
  module.exports[name] = { ...module.exports.default, paths };
}
