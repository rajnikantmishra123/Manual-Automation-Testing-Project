const { expect } = require('@playwright/test');
const AmazonProductPage = require('../PageObject/AmazonProductPage');

class AmazonProductActions {
  constructor(page) {
    this.page = page;
    this.homePage = page;
    this.invalidPage = null;
    this.productPage = new AmazonProductPage(page);
  }

  async verifyAmazonHomepage() {
    await expect(this.page).toHaveURL(/amazon\.in/);
    await expect(this.productPage.searchInput).toBeVisible({
      timeout: 30000,
    });
  }

  async openFirstProduct(productName) {
    await this.productPage.searchInput.fill(productName);
    await this.productPage.searchButton.click();
    await this.page.waitForURL(/\/s\?/, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await expect(this.productPage.searchResultLinks.first()).toBeVisible({
      timeout: 30000,
    });

    // Keep navigation in the same tab so scenario video and end screenshots capture the product page.
    await this.productPage.searchResultLinks.first().evaluate((link) => {
      link.removeAttribute('target');
    });
    const popupPromise = this.page
      .waitForEvent('popup', { timeout: 5000 })
      .catch(() => null);
    await this.productPage.searchResultLinks.first().click();

    const popup = await popupPromise;
    if (popup) {
      await popup.waitForLoadState('domcontentloaded', {
        timeout: 30000,
      });
      this.page = popup;
      this.productPage = new AmazonProductPage(popup);
    } else {
      await this.page.waitForURL(/\/(?:dp|gp\/product|gp\/aw\/d)\//, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
    }

    await expect(this.productPage.productTitle).toBeVisible({
      timeout: 30000,
    });
  }

  async openInvalidProductUrl(productUrl) {
    this.invalidPage = await this.homePage.context().newPage();
    this.page = this.invalidPage;
    this.productPage = new AmazonProductPage(this.invalidPage);

    await this.invalidPage.goto(productUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
  }

  async closeInvalidProductPage() {
    if (this.invalidPage && !this.invalidPage.isClosed()) {
      await this.invalidPage.close();
    }
    this.invalidPage = null;
    this.page = this.homePage;
    this.productPage = new AmazonProductPage(this.homePage);
  }

  async verifyProductDetailsPage() {
    await expect(this.page).toHaveURL(
      /\/(?:dp|gp\/product|gp\/aw\/d)\//
    );
    await expect(this.productPage.productTitle).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyProductTitle() {
    await expect(this.productPage.productTitle).toBeVisible({
      timeout: 30000,
    });
    const title = await this.productPage.productTitle.innerText();
    expect(title.trim()).not.toBe('');
  }

  async verifyProductImage() {
    await expect(this.productPage.productImage.first()).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyProductPrice() {
    await expect(this.productPage.productPrice.first()).toBeVisible({
      timeout: 30000,
    });
    const price = await this.productPage.productPrice.first().innerText();
    expect(price.trim()).not.toBe('');
  }

  async verifyProductDescription() {
    await expect(this.productPage.productDescription.first()).toBeVisible({
      timeout: 30000,
    });
    const description =
      await this.productPage.productDescription.first().innerText();
    expect(description.trim()).not.toBe('');
  }

  async verifyProductRatingIfAvailable() {
    const rating = this.productPage.productRating.first();
    if (await rating.isVisible().catch(() => false)) {
      const text = await rating.innerText();
      expect(text.trim()).not.toBe('');
    }
  }

  async verifyDeliveryIfAvailable() {
    const delivery = this.productPage.deliveryInformation.first();
    if (await delivery.isVisible().catch(() => false)) {
      const text = await delivery.innerText();
      expect(text.trim()).not.toBe('');
    }
  }

  async verifyInvalidUrlHandling() {
    expect(this.invalidPage).not.toBe(this.homePage);
    await expect(this.page).toHaveURL(/INVALID12345/);
    await expect(this.page.locator('body')).toBeVisible({
      timeout: 30000,
    });
    expect(this.page.isClosed()).toBe(false);
  }

  async verifyUnavailableProductHandling() {
    await expect(this.page.locator('body')).toBeVisible({
      timeout: 30000,
    });

    const unavailableVisible = await this.productPage.unavailableIndicator
      .first()
      .isVisible()
      .catch(() => false);
    const errorVisible = await this.productPage.errorIndicator
      .first()
      .isVisible()
      .catch(() => false);
    const searchVisible = await this.productPage.searchInput
      .isVisible()
      .catch(() => false);

    expect(unavailableVisible || errorVisible || searchVisible).toBe(true);
  }
}

module.exports = AmazonProductActions;
