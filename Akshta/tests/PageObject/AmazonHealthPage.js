const BasePage = require('../BaseClass/BasePage');

class AmazonHealthPage extends BasePage {
  constructor(page) {
    super(page);

    this.healthInsuranceLink = page
      .locator('a')
      .filter({ hasText: /Health Insurance/i })
      .first();
    this.getHealthCover = page
      .getByText('Get Health Cover', { exact: true })
      .first();
    this.selfCheckbox = page.locator('tux-checkbox').first();
    this.selfCheckboxInput = page
      .locator('input[type="checkbox"]')
      .first();
    this.addMembers = page
      .getByText('Add Members', { exact: true })
      .last();
    this.pincodeInput = page.locator('input[type="numeric"]').nth(0);
    this.ageInput = page.locator('input[type="numeric"]').nth(1);
    this.checkPremium = page
      .getByText('Check Premium', { exact: true })
      .last();
    this.ageValidationMessage = page
      .locator('tux-text')
      .filter({
        hasText:
          /Age should be 100 years or younger|Age should be 18 years or older|Please enter valid age|Please enter age/,
      })
      .first();
    this.quotesHeading = page
      .getByText(/Select cover amount/i)
      .first();
  }
}

module.exports = AmazonHealthPage;
