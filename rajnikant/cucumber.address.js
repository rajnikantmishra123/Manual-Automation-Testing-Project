module.exports = {
  default: {
    paths: ['BDD/features/amazon-address.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonAddress.steps.js'],
    format: [
      'progress-bar',
      'html:reports/address-cucumber-report.html',
      'json:reports/address-cucumber-report.json'
    ],
    publishQuiet: true
  }
};
