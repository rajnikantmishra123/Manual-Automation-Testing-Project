const { setDefaultTimeout } = require('@cucumber/cucumber');

// 3 minutes timeout to allow manual Amazon login on first run
setDefaultTimeout(180 * 1000);