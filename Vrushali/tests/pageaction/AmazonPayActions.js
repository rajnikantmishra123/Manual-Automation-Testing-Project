const { BasePage } = require('../baselibrary/BasePage');
const { AmazonPayLocators } = require('../pageobject/AmazonPayLocators');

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

  async openAmazonHome() {
    await this.openUrl(AmazonPayLocators.homeUrl);
  }

  async goToAmazonPay() {
    const navLink = this.page
      .locator(AmazonPayLocators.amazonPayNavLink, { hasText: /Amazon Pay/i })
      .first();
    await this.clickAmazonLink(navLink);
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

  async pickLocation(triggerSelector, cityText, fallbackQuery) {
    const input = this.page.locator(AmazonPayLocators.travelInput).first();

    // Flights & Bus auto-open the destination input immediately after selecting source
    if (!(await input.isVisible())) {
      const trigger = this.page.locator(triggerSelector);
      await this.clickElement(trigger);
    }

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
    await this.pickLocation(config.fromTrigger, fromCity, config.fromQueryFallback);
    await this.pickLocation(config.toTrigger, toCity, config.toQueryFallback);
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
