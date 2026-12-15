module.exports = {
  default: {
    paths: ['BDD/features/amazon-alexa.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonAlexa.steps.js'],
    format: [
      'progress-bar',
      'html:reports/alexa-cucumber-report.html',
      'json:reports/alexa-cucumber-report.json'
    ],
    publishQuiet: true
  }
};
