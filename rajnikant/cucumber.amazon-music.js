module.exports = {
  default: {
    paths: ['BDD/features/amazon-music.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonMusic.steps.js'],
    format: [
      'progress-bar',
      'html:reports/amazon-music-cucumber-report.html',
      'json:reports/amazon-music-cucumber-report.json'
    ],
    publishQuiet: true
  }
};
