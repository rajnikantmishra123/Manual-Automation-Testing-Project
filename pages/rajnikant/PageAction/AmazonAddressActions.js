const { BasePage } = require('../BaseClass/BasePage');
const { AmazonAddressPage } = require('../PageObject/AmazonAddressPage');

/**
 * PageAction class handles all user actions on Amazon Address pages.
 * Uses locators from AmazonAddressPage and browser helpers from BasePage.
 */
class AmazonAddressActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async openYourAddressesPage() {
    await this.openUrl(AmazonAddressPage.addressesUrl);

    if (this.page.url().includes('/ap/signin')) {
      throw new Error(
        'User is NOT signed in! Run "npm run save-auth" first to save your signed-in session in auth-state.json.'
      );
    }

    await this.waitForElement(AmazonAddressPage.addAddressCard);
  }

  async openAddAddressForm() {
    await this.openUrl(AmazonAddressPage.addAddressUrl);

    if (this.page.url().includes('/ap/signin')) {
      throw new Error(
        'User is NOT signed in! Run "npm run save-auth" first to save your signed-in session in auth-state.json.'
      );
    }

    await this.waitForElement(AmazonAddressPage.fullNameInput);
  }

  async clearAddressForm() {
    await this.fillInput(AmazonAddressPage.fullNameInput, '');
    await this.fillInput(AmazonAddressPage.mobileInput, '');
    await this.fillInput(AmazonAddressPage.pinCodeInput, '');
    await this.fillInput(AmazonAddressPage.houseDetailsInput, '');
    await this.fillInput(AmazonAddressPage.areaInput, '');
    await this.fillInput(AmazonAddressPage.cityInput, '');
  }

  async fillAddressForm(address) {
    await this.clearAddressForm();

    if (address.fullName) {
      await this.fillInput(AmazonAddressPage.fullNameInput, address.fullName);
    }
    if (address.mobile) {
      await this.fillInput(AmazonAddressPage.mobileInput, address.mobile);
    }
    if (address.pinCode) {
      await this.fillInput(AmazonAddressPage.pinCodeInput, address.pinCode);
      await this.page.locator(AmazonAddressPage.pinCodeInput).press('Tab');

      // Wait for Amazon's PIN lookup to auto-fill State when a 6-digit PIN is entered
      if (String(address.pinCode).trim().length === 6) {
        await this.page
          .waitForFunction(
            (sel) => {
              const el = document.querySelector(sel);
              return el && el.value && el.value.trim() !== '';
            },
            AmazonAddressPage.stateDropdown,
            { timeout: 3500 }
          )
          .catch(() => {});
      } else {
        await this.waitMs(1000);
      }
    }
    if (address.houseDetails) {
      await this.fillInput(AmazonAddressPage.houseDetailsInput, address.houseDetails);
    }
    if (address.area) {
      await this.fillInput(AmazonAddressPage.areaInput, address.area);
    }
    if (address.city) {
      await this.fillInput(AmazonAddressPage.cityInput, address.city);
    }
    if (address.state) {
      const stateSelect = this.page.locator(AmazonAddressPage.stateDropdown);
      if ((await stateSelect.count()) > 0) {
        await stateSelect.selectOption({ label: address.state }).catch(() => {});
      }
    }
  }

  async clickAddAddress() {
    await this.clickElement(AmazonAddressPage.addAddressButton);

    // Wait for either: redirect to Your Addresses, suggestion popup, or inline form error/warning
    await Promise.race([
      this.page.waitForSelector(AmazonAddressPage.addAddressCard, { timeout: 10000 }),
      this.page.waitForSelector(AmazonAddressPage.saveOriginalAddressBtn, { timeout: 10000 }),
      this.page
        .locator('.a-alert-inline-error .a-alert-content, .a-alert-inline-warning .a-alert-content')
        .first()
        .waitFor({ state: 'visible', timeout: 10000 })
    ]).catch(() => {});

    // Handle Amazon "Save original/suggested address" confirmation popup if shown
    if (await this.isElementVisible(AmazonAddressPage.saveOriginalAddressBtn)) {
      await this.page.locator(AmazonAddressPage.saveOriginalAddressBtn).first().click();
      await this.page
        .waitForSelector(AmazonAddressPage.addAddressCard, { timeout: 10000 })
        .catch(() => {});
    }
  }

  async getValidationErrors() {
    // If already redirected to Your Addresses page, there are no form validation errors
    if (await this.isElementVisible(AmazonAddressPage.addAddressCard)) {
      return [];
    }

    const locators = this.page.locator(AmazonAddressPage.errorMessages);
    const count = await locators.count();
    const visibleErrors = [];

    for (let i = 0; i < count; i++) {
      const el = locators.nth(i);
      if (await el.isVisible().catch(() => false)) {
        const text = (await el.innerText().catch(() => '')).trim();
        if (text.length > 0) {
          visibleErrors.push(text);
        }
      }
    }
    return visibleErrors;
  }

  async isAddressSavedAndDisplayed(fullName) {
    await this.waitMs(1500);

    const pageText = await this.page.locator('body').innerText();
    const alreadySubmitted =
      /submitted an address that already exists|already in your address book|already submitted an address/i.test(
        pageText
      );
    if (alreadySubmitted) {
      return true;
    }

    const onAddressesPage =
      this.page.url().includes('/a/addresses') &&
      !this.page.url().includes('/add');
    if (!onAddressesPage) {
      return false;
    }

    return pageText.includes(fullName);
  }

  async enterPinCodeAndGetLocation(pinCode) {
    await this.fillInput(AmazonAddressPage.pinCodeInput, '');
    await this.fillInput(AmazonAddressPage.pinCodeInput, pinCode);
    await this.page.locator(AmazonAddressPage.pinCodeInput).press('Tab');
    await this.waitMs(2000);

    const city = await this.getInputValue(AmazonAddressPage.cityInput);
    const state = await this.page
      .locator(`${AmazonAddressPage.stateDropdown} option:checked`)
      .innerText()
      .catch(() => '');

    return {
      city: city.trim(),
      state: state.trim()
    };
  }
}

module.exports = { AmazonAddressActions };
