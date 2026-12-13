const { expect } = require('@playwright/test');
const AmazonHealthPage = require('../PageObject/AmazonHealthPage');

const amazonPayAuthUrl =
  'https://www.amazon.in/ap/signin?openid.pape.max_auth_age=999999&openid.return_to=https://www.amazon.in/amazonpay/home&openid.identity=http://www.amazon.com/ap/specs/auth/confirm_credentials&openid.assoc_handle=amzn_apay_dashboard_in&openid.mode=checkid_setup&language=en_IN&openid.claimed_id=http://www.amazon.com/ap/specs/auth/confirm_credentials&openid.ns=http://specs.openid.net/auth/2.0';

class AmazonHealthActions {
  constructor(page) {
    this.page = page;
    this.healthPage = new AmazonHealthPage(page);
  }

  async verifyAmazonHomepage() {
    await expect(this.page).toHaveURL(/amazon\.in/);
    await expect(this.page.locator('#twotabsearchtextbox')).toBeVisible({
      timeout: 30000,
    });
  }

  async navigateToHealthInsurance() {
    await this.page.goto(amazonPayAuthUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await this.page.waitForURL(/amazonpay\/home/, { timeout: 30000 });

    await expect(this.healthPage.healthInsuranceLink).toBeVisible({
      timeout: 30000,
    });
    await this.healthPage.healthInsuranceLink.click();
    await this.page.waitForURL(
      /\/ap\/signin|amazonpayinsurance\.in\/health-insurance/,
      { timeout: 30000 }
    );

    if (this.page.url().includes('/ap/signin')) {
      const healthAuthUrl = this.page
        .url()
        .replace(
          'openid.pape.max_auth_age=3600',
          'openid.pape.max_auth_age=86400'
        );
      await this.page.goto(healthAuthUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      });
    }
    await this.page.waitForURL(/amazonpayinsurance\.in\/health-insurance/, {
      timeout: 30000,
    });
    await expect(this.healthPage.getHealthCover).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyHealthInsurancePage() {
    await expect(this.page).toHaveURL(
      /amazonpayinsurance\.in\/health-insurance/
    );
    await expect(this.healthPage.getHealthCover).toBeVisible({
      timeout: 30000,
    });
  }

  async selectMyself() {
    await this.healthPage.getHealthCover.click();
    await this.page.waitForURL(/health-insurance\/members/, {
      timeout: 30000,
    });
    await expect(this.healthPage.selfCheckbox).toBeVisible({
      timeout: 30000,
    });
    await this.healthPage.selfCheckbox.click();
  }

  async verifyMyselfSelected() {
    await expect(this.healthPage.selfCheckboxInput).toBeChecked({
      timeout: 30000,
    });
  }

  async addSelectedMember() {
    await expect(this.healthPage.addMembers).toBeVisible({
      timeout: 30000,
    });
    await this.healthPage.addMembers.click();
    await this.page.waitForURL(/health-insurance\/members$/, {
      timeout: 30000,
    });
    await expect(this.healthPage.ageInput).toBeVisible({
      timeout: 30000,
    });
  }

  async enterAge(age) {
    await this.healthPage.pincodeInput.fill('110001');
    await this.healthPage.ageInput.fill(age);
  }

  async clickCheckPremium() {
    await this.healthPage.checkPremium.click();
  }

  async verifyAgeAccepted() {
    await expect(this.page).toHaveURL(/health-insurance\/quotes/, {
      timeout: 30000,
    });
    await expect(this.healthPage.quotesHeading).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyAgeValidation(expectedMessage) {
    await expect(this.page).toHaveURL(/health-insurance\/members/, {
      timeout: 30000,
    });
    await expect(this.healthPage.ageValidationMessage).toHaveText(
      expectedMessage,
      { timeout: 30000 }
    );
  }
}

module.exports = AmazonHealthActions;
