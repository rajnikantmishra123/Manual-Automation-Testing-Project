const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/amazon-fire-tv.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonFireTv.steps.js'],
    format: getCucumberFormatters('fire-tv'),
    publishQuiet: true
  }
};
