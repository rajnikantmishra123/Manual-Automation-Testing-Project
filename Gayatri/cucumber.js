const reportSuffix = process.env.CUCUMBER_REPORT_SUFFIX
  ? `-${process.env.CUCUMBER_REPORT_SUFFIX}`
  : '';

module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: [
      'BDD/Hooks/**/*.js',
      'BDD/StepDefinitions/**/*.js'
    ],
    format: [
      'progress',
      `html:reports/cucumber-report${reportSuffix}.html`,
      `json:reports/cucumber-report${reportSuffix}.json`
    ]
  }
};
