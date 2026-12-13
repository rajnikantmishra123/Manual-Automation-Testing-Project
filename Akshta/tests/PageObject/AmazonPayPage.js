class AmazonPayPage {
  constructor(page) {
    this.page = page;

    this.amazonPayLink = page.getByText('Amazon Pay', { exact: true }).first();
    this.mobileRechargeLink = page
      .getByText('Mobile Recharge', { exact: true })
      .first();
    this.mobileNumberInput = page.locator(
      'input[name="landingPageMobileNumber"]'
    );
    this.mobileNumberWidget = page.locator('#tuxInput');
    this.continueButton = page.locator('button.continue-button');
    this.errorMessage = page.locator('#tuxInput p.errorMessage');
  }
}

module.exports = AmazonPayPage;