const { expect } = require('@playwright/test');
const BasePage = require('../baseclass/BasePage');
const AmazonProductVariantsPage = require('../pageobject/AmazonProductVariantsPage');

class AmazonProductVariantsActions extends BasePage {
  constructor(page, context) {
    super(page);
    this.context = context;
    this.productPage = new AmazonProductVariantsPage(page);
  }

  setActivePage(page) {
    this.page = page;
    this.productPage = new AmazonProductVariantsPage(page);
  }

  async openHomePage() {
    await this.openUrl(this.productPage.homeUrl);
    await this.assertNotBlocked();
    await this.productPage.searchBox.waitFor({ state: 'visible', timeout: 20000 });
  }

  async searchProduct(productName) {
    await this.fillInput(this.productPage.searchBox, productName);
    await this.clickElement(this.productPage.searchButton);
    await this.productPage.searchResults.first().waitFor({ state: 'visible', timeout: 30000 });
  }

  async openProductByAsin(asin) {
    const searchPage = this.page;
    const pagesBefore = this.context.pages().length;
    const link = this.page.locator(
      `xpath=//*[@id="search"]//a[contains(@href, "/dp/${asin}") and .//h2]`
    ).first();

    if (await link.isVisible().catch(() => false)) {
      await this.clickElement(link);

      for (let attempt = 0; attempt < 20; attempt += 1) {
        const newPage = this.context.pages().find((page) => page !== searchPage);
        if (newPage && this.context.pages().length > pagesBefore) {
          await newPage.waitForLoadState('domcontentloaded');
          this.setActivePage(newPage);
          break;
        }
        if (/\/dp\/|\/gp\/product\//i.test(searchPage.url())) {
          break;
        }
        await this.waitShort(300);
      }
    } else {
      await this.openUrl(`${this.productPage.homeUrl}dp/${asin}`, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      });
    }

    await this.assertNotBlocked();
    await this.productPage.productTitle.waitFor({ state: 'visible', timeout: 30000 });
    const actualAsin = this.page.url().match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
    if (actualAsin !== asin) {
      throw new Error(
        `Amazon opened ${actualAsin || 'an unknown product'} instead of ${asin}.`
      );
    }
  }

  async getProductLinks(limit = 12) {
    const links = [];
    const seenAsins = new Set();
    const count = await this.productPage.searchResults.count();

    for (let index = 0; index < count && links.length < limit; index += 1) {
      const href = await this.productPage.searchResults.nth(index).getAttribute('href');
      const asin = href && href.match(/\/dp\/([A-Z0-9]{10})/i)?.[1];
      if (asin && !seenAsins.has(asin)) {
        seenAsins.add(asin);
        links.push(new URL(href, this.page.url()).toString());
      }
    }

    return links;
  }

  async assertNotBlocked() {
    if (/\/ap\/(?:cvf|captcha)/i.test(this.page.url())) {
      throw new Error('Amazon presented a CAPTCHA/security challenge; product checks cannot continue.');
    }

    const blockedPage = this.page.locator(
      'xpath=//button[contains(normalize-space(.), "Continue shopping")]'
    );
    if (await blockedPage.count() > 0) {
      throw new Error('Amazon is showing a temporary shopping block; retry when the page is available.');
    }
  }

  async getVariantOptions(kind) {
    if (kind === 'size') {
      return this.productPage.sizeOptions;
    }
    if (kind === 'colour') {
      return this.productPage.colourOptions;
    }
    throw new Error(`Unsupported variant kind: ${kind}`);
  }

  async getOptionInfo(option, kind) {
    const labelElement =
      kind === 'colour'
        ? option.locator('xpath=.//img[@alt]').first()
        : option.locator('xpath=.//span[contains(@class, "swatch-title-text-display")]').first();
    const label =
      kind === 'colour'
        ? (await labelElement.getAttribute('alt')) || ''
        : await labelElement.innerText();
    const optionText = (await option.innerText()).trim();
    const className = (await option.getAttribute('class')) || '';
    const initiallyUnavailable = (await option.getAttribute('data-initiallyunavailable')) === 'true';
    const radio = option.locator('xpath=.//input[@role="radio"]').first();
    const disabled = (await radio.getAttribute('disabled')) !== null;
    const ariaDisabled = (await radio.getAttribute('aria-disabled')) === 'true';
    const unavailableText = /currently unavailable|see available options|out of stock/i.test(
      `${label} ${optionText}`
    );

    return {
      label: label.trim(),
      asin: await option.getAttribute('data-asin'),
      unavailable:
        initiallyUnavailable || disabled || ariaDisabled || unavailableText
        || /swatchUnavailable/i.test(className),
      visible: await option.isVisible(),
    };
  }

  async findOption(kind, label) {
    const options = await this.getVariantOptions(kind);
    let hiddenMatch = null;
    for (let index = 0; index < await options.count(); index += 1) {
      const option = options.nth(index);
      const info = await this.getOptionInfo(option, kind);
      if (info.label.toLowerCase() === label.toLowerCase()) {
        if (info.visible) {
          return { option, info };
        }
        hiddenMatch = { option, info };
      }
    }

    return hiddenMatch;
  }

  async getAvailableColours(limit = Number.MAX_SAFE_INTEGER) {
    const options = this.productPage.colourOptions;
    const colours = [];

    for (let index = 0; index < await options.count() && colours.length < limit; index += 1) {
      const option = options.nth(index);
      const info = await this.getOptionInfo(option, 'colour');
      if (info.label && !info.unavailable && info.visible && !colours.includes(info.label)) {
        colours.push(info.label);
      }
    }

    return colours;
  }

  async getAvailableVariants(kind) {
    const options = await this.getVariantOptions(kind);
    const labels = [];
    for (let index = 0; index < await options.count(); index += 1) {
      const option = options.nth(index);
      const info = await this.getOptionInfo(option, kind);
      if (info.label && !info.unavailable && info.visible) {
        labels.push(info.label);
      }
    }
    return [...new Set(labels)];
  }

  async selectVariant(kind, label) {
    const match = await this.findOption(kind, label);
    if (!match) {
      throw new Error(`Amazon does not display a ${kind} option named "${label}".`);
    }
    if (match.info.unavailable || !match.info.visible) {
      throw new Error(`Amazon marks the ${kind} option "${label}" unavailable.`);
    }

    if (kind === 'size') {
      const currentSize = (await this.productPage.selectedSizeLabel.innerText()).trim();
      if (currentSize.toLowerCase() !== label.toLowerCase()) {
        const radio = match.option.locator('xpath=.//input[@role="radio"]').first();
        await this.clickElement(radio);
      }
      await expect(this.productPage.selectedSizeLabel)
        .toContainText(label, { timeout: 20000 });
    } else if ((await this.getSelectedColour()).toLowerCase() !== label.toLowerCase()) {
      const radio = match.option.locator('xpath=.//input[@role="radio"]').first();
      await this.clickElement(radio);
      const selectedRadio = match.option.locator(
        'xpath=.//input[@role="radio" and @aria-checked="true"]'
      ).first();
      await expect(selectedRadio).toBeAttached({ timeout: 20000 });
      await expect.poll(
        () => this.getSelectedColour(),
        { timeout: 20000 }
      ).toBe(label);
    } else {
      const selectedRadio = match.option.locator(
        'xpath=.//input[@role="radio" and @aria-checked="true"]'
      ).first();
      await expect(selectedRadio).toBeAttached({ timeout: 20000 });
    }
    await this.assertNotBlocked();
  }

  async findUnavailableSizeProduct(searchTerm) {
    await this.searchProduct(searchTerm);
    const productUrls = await this.getProductLinks();

    for (const productUrl of productUrls) {
      await this.openUrl(productUrl);
      await this.productPage.productTitle.waitFor({ state: 'visible', timeout: 30000 });
      await this.assertNotBlocked();

      const sizeOptions = this.productPage.sizeOptions;
      for (let index = 0; index < await sizeOptions.count(); index += 1) {
        const option = sizeOptions.nth(index);
        const info = await this.getOptionInfo(option, 'size');
        if (info.unavailable) {
          return {
            productTitle: (await this.productPage.productTitle.innerText()).trim(),
            option,
            label: info.label,
          };
        }
      }
    }

    return null;
  }

  async assertUnavailableSizeCannotBeSelected(option) {
    const info = await this.getOptionInfo(option, 'size');
    expect(info.unavailable, `Size "${info.label}" should be marked unavailable.`).toBe(true);

    const disabledRadio = option.locator(
      'xpath=.//input[@role="radio" and (@disabled or @aria-disabled="true")]'
    );
    const className = (await option.getAttribute('class')) || '';
    const initiallyUnavailable =
      (await option.getAttribute('data-initiallyunavailable')) === 'true';
    const unavailableLabel = /currently unavailable|see available options|out of stock/i.test(
      await option.innerText()
    );
    expect(
      (await disabledRadio.count()) > 0 ||
        unavailableLabel ||
        initiallyUnavailable ||
        /swatchUnavailable/i.test(className),
      `Size "${info.label}" should not be offered as a purchasable option.`
    ).toBe(true);

    await expect(this.productPage.addToCartButton.first()).toBeVisible();
    await expect(this.productPage.buyNowButton.first()).toBeVisible();
  }

  async assertUnavailableColourCannotBeSelected(option) {
    const info = await this.getOptionInfo(option, 'colour');
    expect(info.unavailable, `Colour "${info.label}" should be marked unavailable.`).toBe(true);

    const className = (await option.getAttribute('class')) || '';
    const initiallyUnavailable =
      (await option.getAttribute('data-initiallyunavailable')) === 'true';
    const unavailableLabel = /currently unavailable|see available options|out of stock/i.test(
      await option.innerText()
    );
    expect(
      initiallyUnavailable || unavailableLabel || /swatchUnavailable|aok-hidden/i.test(className),
      `Colour "${info.label}" should be clearly marked unavailable.`
    ).toBe(true);
  }

  async getSelectedColour() {
    const selectedImageAlt = await this.getSelectedColourImageAlt();
    if (selectedImageAlt) {
      return selectedImageAlt.trim();
    }

    await this.productPage.selectedColourLabel.waitFor({ state: 'visible', timeout: 15000 });
    return (await this.productPage.selectedColourLabel.innerText()).trim();
  }

  async getSelectedSize() {
    await this.productPage.selectedSizeLabel.waitFor({ state: 'visible', timeout: 15000 });
    return (await this.productPage.selectedSizeLabel.innerText()).trim();
  }

  async getProductImageSource() {
    await this.productPage.productImage.waitFor({ state: 'attached', timeout: 15000 });
    const source = await this.productPage.productImage.getAttribute('src');
    return source || this.productPage.productImage.getAttribute('data-old-hires');
  }

  async getSelectedColourImageAlt() {
    const selected = this.productPage.colourOptions.locator(
      'xpath=.//input[@role="radio" and @aria-checked="true"]'
    ).first();
    await selected.waitFor({ state: 'attached', timeout: 15000 });
    return selected.locator('xpath=../..//img[@alt]').first().getAttribute('alt');
  }
}

module.exports = { AmazonProductVariantsActions };
