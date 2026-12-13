const { expect } = require('@playwright/test');
const AmazonPayPage = require('../PageObject/AmazonPayPage');

class AmazonPayActions {
  constructor(page) {
    this.page = page;
    this.amazonPayPage = new AmazonPayPage(page);
  }

  async navigateToAmazonPay() {
    await this.page.goto(
      'https://www.amazon.in/ap/signin?openid.pape.max_auth_age=999999&openid.return_to=https://www.amazon.in/amazonpay/home&openid.identity=http://www.amazon.com/ap/specs/auth/confirm_credentials&openid.assoc_handle=amzn_apay_dashboard_in&openid.mode=checkid_setup&language=en_IN&openid.claimed_id=http://www.amazon.com/ap/specs/auth/confirm_credentials&openid.ns=http://specs.openid.net/auth/2.0',
      {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      }
    );
    await this.page.waitForURL(/amazonpay\/home/, { timeout: 30000 });
  }

  async clickMobileRecharge() {
    await this.amazonPayPage.mobileRechargeLink.click();
    await this.page.waitForURL(/mobile-prepaid/, { timeout: 30000 });
  }

  async verifyMobileRechargePage() {
    await expect(this.page).toHaveURL(/mobile-prepaid/);
    await expect(this.amazonPayPage.mobileNumberInput).toBeVisible({
      timeout: 30000,
    });
  }

  async enterMobileNumber(mobileNumber) {
    await this.amazonPayPage.mobileNumberWidget.evaluate(
      (widget, value) => {
        widget.value = value;
        widget.dispatchEvent(
          new CustomEvent('tuxInput', {
            detail: { value },
            bubbles: true,
            composed: true,
          })
        );
        widget.dispatchEvent(
          new Event('input', { bubbles: true, composed: true })
        );
      },
      mobileNumber
    );
  }

  async blurMobileNumber() {
    await this.amazonPayPage.mobileNumberWidget.evaluate((widget) => {
      widget.dispatchEvent(
        new FocusEvent('blur', { bubbles: true, composed: true })
      );
      widget.dispatchEvent(
        new Event('change', { bubbles: true, composed: true })
      );
    });
  }

  async verifyMobileNumberAccepted(mobileNumber) {
    await expect(this.amazonPayPage.mobileNumberWidget).toHaveJSProperty(
      'value',
      mobileNumber
    );
  }

  async clickContinue() {
    await this.blurMobileNumber();
    await this.amazonPayPage.continueButton.evaluate((button) =>
      button.click()
    );
  }

  async verifyValidationMessage(expectedMessage) {
    if (!expectedMessage) {
      await expect(this.amazonPayPage.errorMessage).toHaveCount(0);
      await expect(this.page).toHaveURL(/mobile-prepaid/);
      return;
    }

    await expect(this.amazonPayPage.errorMessage).toBeVisible({
      timeout: 10000,
    });
    await expect(this.amazonPayPage.errorMessage).toContainText(
      expectedMessage
    );
  }

  async verifySuccessfulProceed() {
    await expect(this.page).not.toHaveURL(/mobile-prepaid/);
  }

  async verifyEmptyNumberNotProceed() {
    await expect(this.page).toHaveURL(/mobile-prepaid/);
    const inputValue =
      await this.amazonPayPage.mobileNumberWidget.evaluate((widget) =>
        widget.shadowRoot?.querySelector('input')?.value
      );
    expect(inputValue).toBe('');
  }
}

module.exports = AmazonPayActions;