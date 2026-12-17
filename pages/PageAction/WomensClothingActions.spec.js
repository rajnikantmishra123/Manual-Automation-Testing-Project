const BasePage = require('../BaseClass/BaseWomen.spec');
const WomensClothingPage = require('../PageObject/WomensClothingPage.spec');
const { parsePrice } = require('../../utils/helpers');

/**
 * WomensClothingActions: User actions for Amazon.in Women's Clothing scenarios.
 */
class WomensClothingActions extends BasePage {
  constructor(page, context) {
    super(page);
    this.context = context;
    this.womensPage = new WomensClothingPage(page);
  }

  setActivePage(newPage) {
    this.page = newPage;
    this.womensPage = new WomensClothingPage(newPage);
  }

  async openHomepage() {
    await this.openUrl('https://www.amazon.in/');
    await this.waitShort(1000);
  }

  async openWomensClothingPage() {
    await this.openUrl('https://www.amazon.in/s?k=women+clothing');
    await this.womensPage.searchResults.first().waitFor({ state: 'visible', timeout: 30000 });
  }

  async verifyStaticElements() {
    const logoVisible = await this.isVisible(this.womensPage.amazonLogo, 8000);
    const searchVisible = await this.isVisible(this.womensPage.searchBox, 5000);
    const navVisible = await this.isVisible(this.womensPage.navMenuStrip, 5000);
    const cartVisible = await this.isVisible(this.womensPage.cartIcon, 5000);
    const greeting = await this.getText(this.womensPage.accountGreeting).catch(() => '');
    return { logoVisible, searchVisible, navVisible, cartVisible, greeting };
  }

  async searchWomensProduct(keyword) {
    await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => { });
    if (/\/dp\//i.test(this.page.url()) || !(await this.isVisible(this.womensPage.searchBox, 10000))) {
      await this.openHomepage();
    }
    const previousUrl = this.page.url();
    await this.fillText(this.womensPage.searchBox, keyword, 20000);
    await Promise.all([
      this.page
        .waitForURL((url) => url.href !== previousUrl && /\/s\?/i.test(url.href), { timeout: 30000 })
        .catch(() => null),
      this.womensPage.searchBox.press('Enter'),
    ]);
    await this.page.waitForLoadState('domcontentloaded').catch(() => null);
    await this.waitShort(1200);
  }

  async getSearchResultStats() {
    const hasResults = await this.isVisible(this.womensPage.searchResults, 30000);
    const count = hasResults ? await this.womensPage.searchResults.count() : 0;
    let firstPrice = 0;

    for (let index = 0; index < count; index++) {
      const card = this.womensPage.searchResults.nth(index);
      const offscreenLocator = card.locator('.a-price .a-offscreen').first();
      const offscreenPrice = (await offscreenLocator.count()) ? await offscreenLocator.textContent() : '';
      firstPrice = parsePrice(offscreenPrice);
      if (firstPrice === 0) {
        const wholePrice = card.locator('.a-price-whole').first();
        const visiblePrice = (await wholePrice.count()) ? await wholePrice.textContent() : '';
        firstPrice = parsePrice(visiblePrice);
      }
      if (firstPrice > 0) break;
    }

    return { count, firstPrice };
  }

  async getNoResultsStatus() {
    const msgVisible = await this.isVisible(this.womensPage.noResultsMessage, 8000);
    const query = (await this.womensPage.searchBox.inputValue().catch(() => '')).trim().toLowerCase();
    const cards = await this.womensPage.searchResults.allInnerTexts().catch(() => []);
    const matchingProductCount = query
      ? cards.filter((text) => text.toLowerCase().includes(query)).length
      : cards.length;
    return { msgVisible, matchingProductCount };
  }

  async isNoResultsDisplayed() {
    const msgVisible = await this.isVisible(this.womensPage.noResultsMessage, 8000);
    const count = await this.womensPage.searchResults.count();
    return { msgVisible, count };
  }

  async sortByPriceLowToHigh() {
    const selectEl = this.page.locator('select#s-result-sort-select').first();
    if ((await selectEl.count()) > 0) {
      await selectEl.selectOption('price-asc-rank', { force: true }).catch(() => { });
    } else if (await this.isVisible(this.womensPage.sortDropdown, 4000)) {
      await this.womensPage.sortDropdown.first().click();
      await this.page.getByText('Price: Low to High', { exact: false }).first().click().catch(() => { });
    }
    await this.waitShort(2000);
    await this.womensPage.searchResults.first().waitFor({ state: 'visible', timeout: 20000 });
  }

  async openAvailableWomensProduct(maxTries = 6) {
    const searchPage = this.page;
    await this.womensPage.searchResults.first().waitFor({ state: 'visible', timeout: 30000 });

    for (let i = 0; i < maxTries; i++) {
      const cardText = await this.womensPage.searchResults.nth(i).innerText().catch(() => '');
      if (/within 10 mins|Amazon Now/i.test(cardText)) continue;

      const link = this.womensPage.productLinkAt(i);
      if (!(await this.isVisible(link, 4000))) continue;

      await link.scrollIntoViewIfNeeded().catch(() => { });
      const pagesBefore = this.context.pages().length;
      await link.click();

      let openedNewTab = null;
      for (let w = 0; w < 20; w++) {
        const allPages = this.context.pages();
        if (allPages.length > pagesBefore) {
          openedNewTab = allPages[allPages.length - 1];
          break;
        }
        if (/\/dp\/|\/gp\/product\//i.test(this.page.url())) break;
        await this.waitShort(400);
      }

      if (openedNewTab) {
        await openedNewTab.waitForLoadState('domcontentloaded').catch(() => null);
        this.setActivePage(openedNewTab);
      } else {
        await this.page.waitForLoadState('domcontentloaded').catch(() => null);
      }

      await this.waitShort(1000);
      await this.selectRegularDeliveryIfNeeded();
      await this.selectSizeIfNeeded();

      if (await this.isVisible(this.womensPage.addToCartButton, 5000)) {
        return;
      }

      if (openedNewTab) {
        await openedNewTab.close().catch(() => { });
        this.setActivePage(searchPage);
      } else if (/\/dp\//.test(this.page.url())) {
        await this.page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => null);
        await this.waitShort(1000);
      }
    }

    throw new Error('Could not find an in-stock Women Clothing product with Add to Cart.');
  }

  async selectRegularDeliveryIfNeeded() {
    const almActive = await this.isVisible(this.womensPage.almAccordionActive, 1000);
    const atcVisible = await this.isVisible(this.womensPage.addToCartButton, 1000);
    if ((almActive || !atcVisible) && (await this.isVisible(this.womensPage.regularDeliveryAccordion, 2000))) {
      await this.womensPage.regularDeliveryAccordion.scrollIntoViewIfNeeded().catch(() => { });
      await this.womensPage.regularDeliveryAccordion.click().catch(() => { });
      await this.isVisible(this.womensPage.addToCartButton, 4000);
      await this.waitShort(600);
    }
  }

  async selectSizeIfNeeded() {
    if (await this.isVisible(this.womensPage.sizeDropdown, 1500)) {
      const options = await this.womensPage.sizeDropdown.locator('option').allInnerTexts();
      if (options.length > 1) {
        await this.womensPage.sizeDropdown.selectOption({ index: 1 }).catch(() => { });
        await this.waitShort(1200);
      }
    } else if ((await this.womensPage.sizeButtons.count()) > 0) {
      await this.womensPage.sizeButtons.first().click().catch(() => { });
      await this.waitShort(1200);
    }
  }

  async addCurrentProductToCart() {
    const cartCountBefore = await this.getCartCount();
    const title = await this.getText(this.womensPage.productTitle).catch(() => 'Women Clothing Item');
    await this.clickElement(this.womensPage.addToCartButton);

    if (await this.isVisible(this.womensPage.noThanksWarrantyBtn, 1200)) {
      await this.womensPage.noThanksWarrantyBtn.first().click().catch(() => { });
    }

    const addedMsg = this.page
      .locator('#NATC_SMART_WAGON_CONF_MSG_SUCCESS, #attach-added-to-cart-message, #sw-atc-confirmation, #ewc-content')
      .first();
    for (let w = 0; w < 16; w++) {
      if ((await this.getCartCount()) > cartCountBefore) break;
      if (await addedMsg.isVisible().catch(() => false)) {
        await this.waitShort(500);
        break;
      }
      await this.waitShort(500);
    }
    return title;
  }

  async getCartCount() {
    const text = await this.getText(this.womensPage.cartCountBadge).catch(() => '0');
    return Number.parseInt(text, 10) || 0;
  }

  async goToCartAndClear() {
    await this.openUrl('https://www.amazon.in/gp/cart/view.html?ref_=nav_cart');
    const cartReady = this.page
      .locator('#sc-active-cart .sc-list-item[data-asin], .sc-empty-cart-header, text=/Your Amazon Cart is empty/i')
      .first();
    await this.isVisible(cartReady, 15000);
    await this.waitShort(800);

    let tries = 0;
    while (tries < 15) {
      const itemsCount = await this.womensPage.cartItems.count();
      const badgeCount = await this.getCartCount();
      if (itemsCount === 0 && badgeCount === 0) break;

      if ((await this.womensPage.deleteLinks.count()) > 0) {
        await this.womensPage.deleteLinks.first().click().catch(() => { });
      } else {
        await this.waitShort(800);
        if ((await this.getCartCount()) === 0) break;
      }
      await this.waitShort(1200);
      tries++;
    }
  }
}

module.exports = WomensClothingActions;
