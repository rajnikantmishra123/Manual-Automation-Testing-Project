module.exports = {
  default: {
    paths: ['BDD/features/amazon-fire-tv.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonFireTv.steps.js'],
    format: [
      'progress-bar',
      'html:reports/fire-tv-cucumber-report.html',
      'json:reports/fire-tv-cucumber-report.json'
    ],
    publishQuiet: true
  }
};
