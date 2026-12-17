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
const extentReportDirectory = path.resolve(__dirname, 'reports/extent-report');
fs.mkdirSync(extentReportDirectory, { recursive: true });

const executionStartedAt = new Date();
const executionId = `${executionStartedAt
  .toISOString()
  .replace(/[:.]/g, '-')}-${process.pid}`;
const reportHtmlPaths = [];

function createProfile({ paths, tags, reportName }) {
  const browserSuffix = process.env.BROWSER
    ? `-${process.env.BROWSER.replace(/[^a-z0-9_-]/gi, '-')}`
    : '';
  const configuredSuffix = process.env.BROWSER_REPORT_SUFFIX
    ? `-${process.env.BROWSER_REPORT_SUFFIX.replace(/[^a-z0-9_-]/gi, '-')}`
    : '';
  const reportFileName = `${reportName}-${executionId}${browserSuffix}${configuredSuffix}`;
  const extentReportArgument = path
    .relative(
      __dirname,
      path.resolve(extentReportDirectory, `cucumber-${reportFileName}.html`)
    )
    .split(path.sep)
    .join('/');
  const htmlReportPath = path.resolve(
    reportDirectory,
    `${reportFileName}.html`
  );
  const htmlReportArgument = path
    .relative(__dirname, htmlReportPath)
    .split(path.sep)
    .join('/');
  reportHtmlPaths.push(htmlReportPath);
  const profile = {
    ...common,
    paths,
    format: [
      'progress-bar',
      'summary',
      `cucumber-js-extent:${extentReportArgument}`,
      `html:${htmlReportArgument}`,
      `json:reports/cucumber-report/${reportFileName}.json`,
    ],
  };

  if (tags) profile.tags = tags;
  return profile;
}

process.on('exit', () => {
  const executionDateTime = executionStartedAt.toLocaleString();
  for (const htmlReportPath of reportHtmlPaths) {
    if (!fs.existsSync(htmlReportPath)) continue;

    const html = fs.readFileSync(htmlReportPath, 'utf8');
    const executionBanner =
      `<aside style="padding:10px 16px;background:#f3f6fa;color:#333;font:14px sans-serif">` +
      `<strong>Execution date and time:</strong> ${executionDateTime}</aside>`;
    const updatedHtml = html.replace(
      /<body\b[^>]*>/i,
      (bodyTag) => `${bodyTag}${executionBanner}`
    );

    if (updatedHtml === html) {
      throw new Error(`Could not add execution date to report: ${htmlReportPath}`);
    }

    fs.writeFileSync(htmlReportPath, updatedHtml);
  }
});

module.exports = {
  default: createProfile({
    paths: featureFiles,
    reportName: 'all-features',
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
