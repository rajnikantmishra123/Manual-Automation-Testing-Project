const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/amazon-alexa.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonAlexa.steps.js'],
    format: getCucumberFormatters('alexa'),
    publishQuiet: true
  }
};
