const { expect } = require('@playwright/test');
const path = require('node:path');
const AmazonPayPage = require('../PageObject/AmazonPayPage');

const authFile = path.resolve(__dirname, '../../reports/auth-state.json');

class AmazonPayActions {
  constructor(page) {
    this.page = page;
    this.amazonPayPage = new AmazonPayPage(page);
  }

  async navigateToAmazonPay() {
    await this.page.goto('https://www.amazon.in/amazonpay/home', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await this.waitForAmazonPayPage(/amazonpay\/home/);
  }

  async clickMobileRecharge() {
    await this.amazonPayPage.mobileRechargeLink.click({
      noWaitAfter: true,
    });
    await this.waitForAmazonPayPage(/mobile-prepaid/);
  }

  async waitForAmazonPayPage(urlPattern) {
    const authenticationPattern = /\/ap\/signin|\/ap\/cvf/;
    const deadline = Date.now() + 120000;
    let signInPromptShown = false;

    while (Date.now() < deadline) {
      const currentUrl = new URL(this.page.url());
      if (authenticationPattern.test(currentUrl.pathname)) {
        if (!signInPromptShown) {
          console.log(
            '\n>>> Amazon Pay needs a fresh sign-in. Complete it in the browser window.'
          );
          signInPromptShown = true;
        }

        const pageText = await this.page
          .locator('body')
          .innerText()
          .catch(() => '');
        if (/password is incorrect|incorrect password/i.test(pageText)) {
          throw new Error(
            'Amazon rejected the sign-in password. Correct the Amazon sign-in, then rerun the Pay scenarios.'
          );
        }
      } else if (urlPattern.test(currentUrl.pathname)) {
        if (signInPromptShown) {
          await this.page.context().storageState({ path: authFile });
          console.log('Amazon session refreshed and saved for later scenarios.');
        }
        return;
      }

      await this.page.waitForTimeout(250);
    }

    if (authenticationPattern.test(new URL(this.page.url()).pathname)) {
      throw new Error(
        'Amazon Pay is still waiting for sign-in or verification. Complete it in the browser, then rerun the Pay scenarios.'
      );
    }

    throw new Error(
      `Timed out waiting for the Amazon Pay page. Current URL: ${this.page.url()}`
    );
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
