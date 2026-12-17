const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/amazon-address.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonAddress.steps.js'],
    format: getCucumberFormatters('address'),
    publishQuiet: true
  }
};
