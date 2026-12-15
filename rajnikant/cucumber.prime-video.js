module.exports = {
  default: {
    paths: ['BDD/features/amazon-prime-video.feature'],
    require: ['BDD/Hooks/**/*.js', 'BDD/StepDefinitions/amazonPrimeVideo.steps.js'],
    format: [
      'progress-bar',
      'html:reports/prime-video-cucumber-report.html',
      'json:reports/prime-video-cucumber-report.json'
    ],
    publishQuiet: true
  }
};
