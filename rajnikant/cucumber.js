module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/**/*.js'],
    format: [
      'progress-bar',
      'html:reports/cucumber-report.html',
      'json:reports/cucumber-report.json'
    ],
    publishQuiet: true
  }
};
