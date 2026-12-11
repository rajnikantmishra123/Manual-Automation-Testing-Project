module.exports = {
  default: {
    paths: ['BDD/features/**/*.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinition/**/*.js'],
    format: ['summary', 'html:reports/cucumber-report.html'],
  },
};
