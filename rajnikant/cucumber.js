const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/**/*.js'],
    format: getCucumberFormatters('all-scenarios'),
    publishQuiet: true
  }
};
