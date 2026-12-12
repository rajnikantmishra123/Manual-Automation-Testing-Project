module.exports = {
  default: {
    require: ['BDD/support/**/*.js', 'BDD/steps/**/*.js'],
    format: [
      'progress-bar',
      `html:reports/cucumber-report-${process.env.CUCUMBER_BROWSER || 'chrome'}.html`,
    ],
  },
};
