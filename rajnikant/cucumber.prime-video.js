const { getCucumberFormatters } = require('./util/cucumberReportConfig');

module.exports = {
  default: {
    paths: ['BDD/features/amazon-prime-video.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonPrimeVideo.steps.js'],
    format: getCucumberFormatters('prime-video'),
    publishQuiet: true
  }
};
