const fs = require('node:fs');
const path = require('node:path');

const common = {
  require: [
    'BDD/StepDefinition/**/*.js',
    'BDD/Hooks/**/*.js',
  ],
  formatOptions: {
    snippetInterface: 'async-await',
  },
};

const featureFiles = [
  'BDD/features/amazon-books.feature',
  'BDD/features/amazon-flights.feature',
  'BDD/features/amazon-health.feature',
  'BDD/features/amazon-pay.feature',
  'BDD/features/amazon-product.feature',
];

const reportDirectory = path.resolve(__dirname, 'reports/cucumber-report');
fs.mkdirSync(reportDirectory, { recursive: true });

function createProfile({ paths, tags, reportName }) {
  const reportSuffix = process.env.BROWSER_REPORT_SUFFIX || '';
  const profile = {
    ...common,
    paths,
    format: [
      'progress-bar',
      'summary',
      `html:reports/cucumber-report/${reportName}${reportSuffix}.html`,
      `json:reports/cucumber-report/${reportName}${reportSuffix}.json`,
    ],
  };

  if (tags) profile.tags = tags;
  return profile;
}

module.exports = {
  default: createProfile({
    paths: featureFiles,
    reportName: 'index',
  }),
  books: createProfile({
    paths: ['BDD/features/amazon-books.feature'],
    reportName: 'amazon-books',
  }),
  flights: createProfile({
    paths: ['BDD/features/amazon-flights.feature'],
    reportName: 'amazon-flights',
  }),
  health: createProfile({
    paths: ['BDD/features/amazon-health.feature'],
    reportName: 'amazon-health',
  }),
  pay: createProfile({
    paths: ['BDD/features/amazon-pay.feature'],
    reportName: 'amazon-pay',
  }),
  product: createProfile({
    paths: ['BDD/features/amazon-product.feature'],
    reportName: 'amazon-product',
  }),
  positive: createProfile({
    paths: featureFiles,
    tags: '@positive or @Positive',
    reportName: 'positive',
  }),
  negative: createProfile({
    paths: featureFiles,
    tags: '@negative or @Negative',
    reportName: 'negative',
  }),
  static: createProfile({
    paths: featureFiles,
    tags: '@static or @Static',
    reportName: 'static',
  }),
  datadriven: createProfile({
    paths: featureFiles,
    tags: '@data_driven or @DataDriven',
    reportName: 'data-driven',
  }),
  parameterized: createProfile({
    paths: featureFiles,
    tags: '@parameterised or @Parameterized',
    reportName: 'parameterized',
  }),
};
