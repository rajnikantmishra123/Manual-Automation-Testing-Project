const { expect } = require('@playwright/test');

const TRAVEL_CONFIG = {
  Flights: {
    linkSelector: 'a[href*="/flights"][href*="apay_deskhome_Flights"]',
    urlPattern: /\/flights/,
    fromTrigger: '#fl_lp_route span.sizeMedium >> nth=0',
    toTrigger: '#fl_lp_route span.sizeMedium >> nth=1',
    searchButton: '#fl_lp_search button',
    resultUrlPattern: /\/flights\/results|\/flights\/search/,
    fromQueryFallback: 'Mumbai',
    toQueryFallback: 'New Delhi',
  },
  Bus: {
    linkSelector: 'a[href*="/bus-tickets"][href*="apay_deskhome_Buses"]',
    urlPattern: /\/bus-tickets/,
    fromTrigger: '#bs_lp_route div.sizeMedium, #bs_lp_route span.sizeMedium >> nth=0',
    toTrigger: '#bs_lp_route div.sizeMedium, #bs_lp_route span.sizeMedium >> nth=1',
    searchButton: '#bs_lp_search button',
    resultUrlPattern: /\/bus-tickets\/search/,
    fromQueryFallback: 'Mumbai',
    toQueryFallback: 'Delhi',
  },
  Train: {
    linkSelector: 'a[href*="/train-tickets"][href*="apay_deskhome_Trains"]',
    urlPattern: /\/train-tickets/,
    fromTrigger: '#tr-lp-route span.sizeLarge >> nth=0',
    toTrigger: '#tr-lp-route span.sizeLarge >> nth=1',
    searchButton: '#tr-lp-search button',
    resultUrlPattern: /\/train-tickets\/search/,
    fromQueryFallback: 'Mumbai',
    toQueryFallback: 'New Delhi',
  },
};

class AmazonPayPage {
  constructor(page) {
    this.page = page;
  }

  assertAmazonSessionAvailable() {
    if (/\/ap\/(?:signin|cvf|captcha)/i.test(this.page.url())) {
      throw new Error(
        'Amazon requires sign-in or a security verification challenge. Complete it in a browser, then run "npm run auth" to refresh auth.json.'
      );
    }
  }

  async waitForAmazonLocator(locator, timeout = 15000) {
    try {
      await locator.waitFor({ state: 'visible', timeout });
    } catch (error) {
      this.assertAmazonSessionAvailable();
      throw error;
    }
  }

  async waitForAmazonUrl(pattern, timeout = 20000) {
    try {
      await this.page.waitForURL(pattern, { timeout });
    } catch (error) {
      this.assertAmazonSessionAvailable();
      throw error;
    }
  }

  async openHome(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    this.assertAmazonSessionAvailable();
  }

  async clickAmazonPay() {
    this.assertAmazonSessionAvailable();
    const navLink = this.page.locator('#nav-xshop a', { hasText: /Amazon Pay/i }).first();
    await this.waitForAmazonLocator(navLink);
    await navLink.click().catch(() => {});

    try {
      await this.page.waitForURL(
        /\/amazonpay\/home|\/gp\/sva\/dashboard|\/ap\/(?:signin|cvf|captcha)/i,
        { timeout: 40000 }
      );
    } catch (error) {
      const currentUrl = this.page.url();
      if (!/\/amazonpay\/home|\/gp\/sva\/dashboard|\/ap\/(?:signin|cvf|captcha)/i.test(currentUrl)) {
        await this.page.goto('https://www.amazon.in/amazonpay/home', {
          waitUntil: 'domcontentloaded',
          timeout: 40000,
        });
        await this.page.waitForURL(
          /\/amazonpay\/home|\/gp\/sva\/dashboard|\/ap\/(?:signin|cvf|captcha)/i,
          { timeout: 40000 }
        ).catch(() => {});
      } else {
        throw error;
      }
    }
    this.assertAmazonSessionAvailable();
  }

  async clickAddMoney() {
    this.assertAmazonSessionAvailable();
    const link = this.page.locator('a[href*="/apay/landing/add-money"]').first();
    await this.waitForAmazonLocator(link);
    await link.click();
    await this.waitForAmazonUrl(/\/apay\/landing\/add-money|\/ap\/(?:signin|cvf|captcha)/i);
  }

  async enterAddMoneyAmount(amount) {
    const input = this.page.locator('input[name="addMoneyAmountValue"]:visible').first();
    await input.waitFor({ state: 'visible' });
    await input.fill(amount);
  }

  async expectAddMoneyError(expectedText) {
    const errorEl = this.page.locator('p.errorMessage:visible').first();
    await expect(errorEl).toBeVisible({ timeout: 10000 });
    await expect(errorEl).toContainText(new RegExp(expectedText, 'i'));
  }

  async clickAddGiftCard() {
    this.assertAmazonSessionAvailable();
    const link = this.page.locator('a[href*="AddGiftCard"]').first();
    await this.waitForAmazonLocator(link);
    await link.click();
    await this.waitForAmazonUrl(/\/apay-products\/gc\/claimCode|\/gp\/aw\/ya\/gcb|\/ap\/(?:signin|cvf|captcha)/i);
  }

  async enterGiftCardCode(code) {
    const input = this.page.locator('input[name="claimCode"]:visible').first();
    await input.waitFor({ state: 'visible' });
    await input.fill(code);
  }

  async clickAddGiftCardToWallet() {
    const button = this.page.locator('button.tux-button:visible').first();
    await button.waitFor({ state: 'visible' });
    await button.click();
  }

  async expectGiftCardError(expectedText) {
    const errorEl = this.page.locator('p.errorMessage:visible').first();
    await expect(errorEl).toBeVisible({ timeout: 15000 });
    await expect(errorEl).toContainText(new RegExp(expectedText, 'i'));
  }

  getTravelConfig(mode) {
    const config = TRAVEL_CONFIG[mode];
    if (!config) {
      throw new Error(`Unsupported travel mode: ${mode}`);
    }
    return config;
  }

  async selectTravelMode(mode) {
    this.assertAmazonSessionAvailable();
    const config = this.getTravelConfig(mode);
    const link = this.page.locator(config.linkSelector).first();
    await this.waitForAmazonLocator(link);
    await link.click();
    await this.waitForAmazonUrl(new RegExp(`${config.urlPattern.source}|\\/ap\\/(?:signin|cvf|captcha)`, 'i'));
  }

  async pickLocation(triggerSelector, cityText, fallbackQuery) {
    const input = this.page
      .locator('#a-page input:visible:not(#twotabsearchtextbox):not([type="submit"]):not([type="radio"]):not([type="checkbox"])')
      .first();

    // Flights & Bus auto-open the destination input immediately after selecting source
    if (!(await input.isVisible())) {
      const trigger = this.page.locator(triggerSelector);
      await trigger.waitFor({ state: 'visible', timeout: 15000 });
      await trigger.click();
      await input.waitFor({ state: 'visible', timeout: 10000 });
    }

    await input.click();
    await input.fill('');
    await input.pressSequentially(cityText, { delay: 40 });

    const suggestionList = this.page.locator('#a-page div._32608d65:visible');
    const matchRegex = new RegExp(fallbackQuery, 'i');
    const matchingOption = suggestionList.filter({ hasText: matchRegex }).first();

    try {
      await matchingOption.waitFor({ state: 'visible', timeout: 5000 });
    } catch {
      // Fallback for city aliases (e.g., Bus lists "Delhi" rather than "New Delhi")
      await input.fill('');
      await input.pressSequentially(fallbackQuery, { delay: 40 });
      await matchingOption.waitFor({ state: 'visible', timeout: 8000 });
    }

    await matchingOption.click();
  }

  async enterTravelRoute(mode, fromCity, toCity) {
    const config = this.getTravelConfig(mode);
    await this.pickLocation(config.fromTrigger, fromCity, config.fromQueryFallback);
    await this.pickLocation(config.toTrigger, toCity, config.toQueryFallback);
  }

  async clickTravelSearch(mode) {
    const config = this.getTravelConfig(mode);
    const button = this.page.locator(config.searchButton).first();
    await button.waitFor({ state: 'visible', timeout: 10000 });
    await button.click();
  }

  async expectTravelResults(mode) {
    const config = this.getTravelConfig(mode);
    await this.page.waitForURL(config.resultUrlPattern, { timeout: 30000 });
    await expect(this.page).toHaveURL(config.resultUrlPattern);
  }
}

module.exports = { AmazonPayPage };
