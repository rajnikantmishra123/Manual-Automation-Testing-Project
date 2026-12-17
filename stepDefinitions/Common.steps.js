const { Given } = require('@cucumber/cucumber');
const BasePage = require('../pages/gayatri/BaseClass/BasePage');

Given('the user is logged in on Amazon.in', async function () {
  const basePage = new BasePage(this.session.page, this.session.context);
  await basePage.openAmazonHomeAndVerifyLogin();
});
