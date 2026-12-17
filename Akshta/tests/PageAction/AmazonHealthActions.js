const { expect } = require('@playwright/test');
const path = require('node:path');
const AmazonHealthPage = require('../PageObject/AmazonHealthPage');
const { waitForAuthenticatedAmazonUrl } = require('../../scripts/amazon-auth');

const amazonPayHomeUrl = 'https://www.amazon.in/amazonpay/home';
const authFile = path.resolve(__dirname, '../../reports/auth-state.json');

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
    await this.page.goto(amazonPayHomeUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await waitForAuthenticatedAmazonUrl(
      this.page,
      /\/amazonpay\/home\/?$/,
      'Amazon Pay Health Insurance'
    );
    await this.page.context().storageState({ path: authFile });

    await expect(this.healthPage.healthInsuranceLink).toBeVisible({
      timeout: 30000,
    });
    await this.healthPage.healthInsuranceLink.evaluate((link) => {
      link.target = '_self';
      link.click();
    });

    await this.page.waitForURL(
      /\/ap\/signin|amazonpayinsurance\.in\/health-insurance/,
      { waitUntil: 'domcontentloaded', timeout: 60000 }
    );

    if (this.page.url().includes('/ap/signin')) {
      try {
        // Amazon may require a fresh password or verification for insurance.
        // Keep the sign-in page open so it can be completed in the visible
        // browser instead of restarting the authentication redirect.
        await this.page.waitForURL(/amazonpayinsurance\.in\/health-insurance/, {
          waitUntil: 'domcontentloaded',
          timeout: 180000,
        });
      } catch {
        throw new Error(
          'Amazon requires a fresh sign-in to open Health Insurance. Complete sign-in in the browser, then rerun the health scenarios.'
        );
      }
      await this.page.context().storageState({ path: authFile });
    }
    await this.page.waitForURL(/amazonpayinsurance\.in\/health-insurance/, {
      waitUntil: 'domcontentloaded',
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
      waitUntil: 'domcontentloaded',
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
      waitUntil: 'domcontentloaded',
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
