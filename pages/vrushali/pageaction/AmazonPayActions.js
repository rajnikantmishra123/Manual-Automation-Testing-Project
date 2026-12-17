const { expect } = require('@playwright/test');
const { AmazonPayLocators } = require('../pageobject/AmazonPayLocators');
const BasePage = require('../baseclass/BasePage');

class AmazonPayActions extends BasePage {
  constructor(page) {
    super(page);
  }

  async assertAuthenticated() {
    const currentUrl = this.page.url();
    if (/\/ap\/(?:cvf|captcha)/i.test(currentUrl)) {
      throw new Error(
        'Amazon requires a security verification challenge. Complete it in a browser, then run "npm run auth" to refresh auth.json.'
      );
    }
    if (AmazonPayLocators.signInUrlPattern.test(currentUrl)) {
      throw new Error(
        'Amazon session in auth.json expired (redirected to Sign In). Run "npm run auth" to refresh your session.'
      );
    }
  }

  async clickAmazonLink(locator) {
    try {
      await this.clickElement(locator);
    } catch (error) {
      await this.assertAuthenticated();
      throw error;
    }
  }

  async waitForAmazonUrl(pattern) {
    try {
      await this.waitForUrl(pattern);
    } catch (error) {
      await this.assertAuthenticated();
      throw error;
    }
  }

  async goToAmazonPay() {
    await this.openUrl(AmazonPayLocators.amazonPayHomeUrl);
    if (await this.page.getByText(/traffic is piling up on that page/i).isVisible()) {
      throw new Error('Amazon is temporarily unavailable. Wait a few minutes, then rerun the tests.');
    }
    await this.waitForAmazonUrl(/\/amazonpay\/home|\/gp\/sva\/dashboard|\/ap\/signin|\/ap\/(?:cvf|captcha)/i);
    await this.assertAuthenticated();
    await this.page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  }

  async openAddMoney() {
    await this.assertAuthenticated();
    const link = this.page.locator(AmazonPayLocators.addMoney.link).first();
    await this.clickAmazonLink(link);
    await this.waitForAmazonUrl(/\/apay\/landing\/add-money|\/ap\/signin|\/ap\/(?:cvf|captcha)/i);
    await this.assertAuthenticated();
  }

  async enterAddMoneyAmount(amount) {
    const input = this.page.locator(AmazonPayLocators.addMoney.amountInput).first();
    await this.fillInput(input, amount);
  }

  async verifyAddMoneyError(expectedText) {
    const errorEl = this.page.locator(AmazonPayLocators.addMoney.errorMessage).first();
    await this.expectVisibleText(errorEl, expectedText);
  }

  async openAddGiftCard() {
    await this.assertAuthenticated();
    const link = this.page.locator(AmazonPayLocators.addGiftCard.link).first();
    await this.clickAmazonLink(link);
    await this.waitForAmazonUrl(/\/apay-products\/gc\/claimCode|\/gp\/aw\/ya\/gcb|\/ap\/signin|\/ap\/(?:cvf|captcha)/i);
    await this.assertAuthenticated();
  }

  async enterGiftCardCode(code) {
    const input = this.page.locator(AmazonPayLocators.addGiftCard.claimCodeInput).first();
    await this.fillInput(input, code);
  }

  async submitGiftCard() {
    const button = this.page.locator(AmazonPayLocators.addGiftCard.submitButton).first();
    await this.clickElement(button);
  }

  async verifyGiftCardError(expectedText) {
    const errorEl = this.page.locator(AmazonPayLocators.addGiftCard.errorMessage).first();
    const captcha = this.page.locator(AmazonPayLocators.captchaHeading).first();
    await errorEl.or(captcha).waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});

    if (await captcha.isVisible().catch(() => false)) {
      throw new Error(
        'Blocked by Amazon anti-bot CAPTCHA ("Let\'s confirm you are human") on Gift Card page.'
      );
    }
    await this.expectVisibleText(errorEl, expectedText);
  }

  getTravelConfig(mode) {
    const config = AmazonPayLocators.travelModes[mode];
    if (!config) {
      throw new Error(`Unsupported travel mode: ${mode}`);
    }
    return config;
  }

  async openTravelMode(mode) {
    await this.assertAuthenticated();
    const config = this.getTravelConfig(mode);
    const link = this.page.locator(config.linkSelector).first();
    await this.clickAmazonLink(link);
    await this.waitForAmazonUrl(new RegExp(`${config.urlPattern.source}|\\/ap\\/(?:signin|cvf|captcha)`, 'i'));
    await this.assertAuthenticated();
  }

  async pickLocation(routeSelector, triggerSelector, cityText, fallbackQuery, fieldIndex) {
    const route = this.page.locator(routeSelector);
    const routeInputs = route.getByRole('textbox').filter({ visible: true });
    const pageInputs = this.page.getByRole('textbox').filter({ visible: true });
    let inputLocator = routeInputs;
    let inputCount = await inputLocator.count();

    if (inputCount === 0) {
      inputLocator = pageInputs;
      inputCount = await inputLocator.count();
    }

    if (inputCount === 0) {
      const trigger = this.page.locator(triggerSelector).filter({ visible: true }).first();
      await this.clickElement(trigger);
      inputCount = await routeInputs.count();
      inputLocator = routeInputs;
      if (inputCount === 0) {
        inputLocator = pageInputs;
        inputCount = await inputLocator.count();
      }
      if (inputCount === 0) {
        await pageInputs.first().waitFor({ state: 'visible', timeout: 10000 });
        inputCount = await pageInputs.count();
        inputLocator = pageInputs;
      }
    }

    const input = inputLocator.nth(Math.min(fieldIndex, inputCount - 1));
    await this.typeSequentially(input, cityText);

    const suggestionList = this.page.locator(AmazonPayLocators.travelSuggestionItem);
    const matchingOption = suggestionList.filter({ hasText: new RegExp(fallbackQuery, 'i') }).first();

    try {
      await matchingOption.waitFor({ state: 'visible', timeout: 5000 });
    } catch {
      // Fallback for city aliases (e.g., Bus lists "Delhi" rather than "New Delhi")
      await this.typeSequentially(input, fallbackQuery);
      await matchingOption.waitFor({ state: 'visible', timeout: 8000 });
    }

    await matchingOption.click();
  }

  async enterTravelRoute(mode, fromCity, toCity) {
    const config = this.getTravelConfig(mode);
    await this.pickLocation(
      config.routeSelector,
      config.fromTrigger,
      fromCity,
      config.fromQueryFallback,
      0
    );
    await this.pickLocation(
      config.routeSelector,
      config.toTrigger,
      toCity,
      config.toQueryFallback,
      1
    );
  }

  async searchTravel(mode) {
    const config = this.getTravelConfig(mode);
    const button = this.page.locator(config.searchButton).first();
    await this.clickElement(button);
  }

  async verifyTravelResults(mode) {
    const config = this.getTravelConfig(mode);
    await this.expectUrlMatch(config.resultUrlPattern);
  }
}

module.exports = { AmazonPayActions };
