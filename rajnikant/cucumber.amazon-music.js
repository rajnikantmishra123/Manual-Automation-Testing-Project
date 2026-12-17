const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/amazon-music.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonMusic.steps.js'],
    format: getCucumberFormatters('amazon-music'),
    publishQuiet: true
  }
};
