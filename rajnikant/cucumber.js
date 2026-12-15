module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/**/*.js'],
    format: [
      'progress-bar',
      `html:reports/cucumber-${process.env.BROWSER || 'chromium'}-report.html`,
      `json:reports/cucumber-${process.env.BROWSER || 'chromium'}-report.json`
    ],
    publishQuiet: true
  }
};
