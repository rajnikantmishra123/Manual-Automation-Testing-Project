const BasePage = require('../BaseClass/BasePage.spec');
const AmazonCartPage = require('../PageObject/AmazonCartPage.spec');
const { parsePrice } = require('../../utils/helpers');

/**
 * AmazonCartActions: Simple methods that perform user actions on Amazon.in.
 */
class AmazonCartActions extends BasePage {
  constructor(page, context) {
    super(page);
    this.context = context;
    this.cartPage = new AmazonCartPage(page);
  }

  // Switch active page if a product opens in a new tab
  setActivePage(newPage) {
    this.page = newPage;
    this.cartPage = new AmazonCartPage(newPage);
  }

  // Open Amazon India homepage
  async openHomepage() {
    await this.openUrl('https://www.amazon.in/');
    await this.waitShort(1200);
  }

  // Verify static elements on Homepage loaded properly
  async verifyHomepageLoaded() {
    const logoVisible = await this.isVisible(this.cartPage.amazonLogo, 8000);
    const searchVisible = await this.isVisible(this.cartPage.searchBox, 5000);
    const navVisible = await this.isVisible(this.cartPage.navMenuStrip, 5000);
    const cartVisible = await this.isVisible(this.cartPage.cartIcon, 5000);
    const greeting = await this.getText(this.cartPage.accountGreeting).catch(() => '');
    return { logoVisible, searchVisible, navVisible, cartVisible, greeting };
  }

  // Search a product in the top search bar and wait until search results URL (/s?) loads
  async searchProduct(productName) {
    // If we are on a product page with a side-sheet overlay, go to homepage first so search bar is clear
    if (/\/dp\//i.test(this.page.url())) {
      await this.openHomepage();
    }
    await this.fillText(this.cartPage.searchBox, productName);
    await Promise.all([
      this.page.waitForURL(/\/s\?/i, { timeout: 30000 }).catch(() => null),
      this.cartPage.searchBox.press('Enter'),
    ]);
    await this.page.waitForLoadState('domcontentloaded').catch(() => null);
    await this.waitShort(1500);
  }

  // Click an available product (skipping Amazon Now 10-min items) and open its Product Page
  async openAvailableProduct(maxTries = 6) {
    const searchPage = this.page;
    await this.cartPage.searchResults.first().waitFor({ state: 'visible', timeout: 30000 });

    for (let i = 0; i < maxTries; i++) {
      const cardText = await this.cartPage.searchResults.nth(i).innerText().catch(() => '');
      if (/within 10 mins|Amazon Now/i.test(cardText)) {
        continue; // Skip 10-min quick delivery items (they use a separate cart)
      }

      const link = this.cartPage.productLinkAt(i);
      if (!(await this.isVisible(link, 4000))) continue;

      await link.scrollIntoViewIfNeeded().catch(() => { });

      // Watch for either a new browser tab OR same-tab navigation to product page
      const pagesBefore = this.context.pages().length;
      await link.click();

      let openedNewTab = null;
      for (let w = 0; w < 20; w++) {
        const allPages = this.context.pages();
        if (allPages.length > pagesBefore) {
          openedNewTab = allPages[allPages.length - 1];
          break;
        }
        if (/\/dp\/|\/gp\/product\//i.test(this.page.url())) {
          break;
        }
        await this.waitShort(400);
      }

      if (openedNewTab) {
        await openedNewTab.waitForLoadState('domcontentloaded').catch(() => null);
        this.setActivePage(openedNewTab);
      } else {
        await this.page.waitForLoadState('domcontentloaded').catch(() => null);
      }

      await this.waitShort(1200);

      // Switch from Amazon Now (10-min quick delivery) to regular One-time purchase if needed
      await this.selectRegularDeliveryIfNeeded();

      // Select a size automatically if this is clothing/dress requiring size selection
      await this.selectSizeIfNeeded();

      if (await this.isVisible(this.cartPage.addToCartButton, 5000)) {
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

    throw new Error('Could not find an in-stock product with an Add to Cart button.');
  }

  // Helper: Switch from Amazon Now accordion to regular One-time purchase so #add-to-cart-button is active
  async selectRegularDeliveryIfNeeded() {
    const almActive = await this.isVisible(this.cartPage.almAccordionActive, 1000);
    const atcVisible = await this.isVisible(this.cartPage.addToCartButton, 1000);
    if ((almActive || !atcVisible) && (await this.isVisible(this.cartPage.regularDeliveryAccordion, 2000))) {
      await this.cartPage.regularDeliveryAccordion.scrollIntoViewIfNeeded().catch(() => { });
      await this.cartPage.regularDeliveryAccordion.click().catch(() => { });
      await this.isVisible(this.cartPage.addToCartButton, 4000);
      await this.waitShort(800);
    }
  }

  // Helper: Select first available size on apparel/dress pages
  async selectSizeIfNeeded() {
    if (await this.isVisible(this.cartPage.sizeDropdown, 1500)) {
      const options = await this.cartPage.sizeDropdown.locator('option').allInnerTexts();
      if (options.length > 1) {
        await this.cartPage.sizeDropdown.selectOption({ index: 1 }).catch(() => { });
        await this.waitShort(1500);
      }
    } else if ((await this.cartPage.sizeButtons.count()) > 0) {
      await this.cartPage.sizeButtons.first().click().catch(() => { });
      await this.waitShort(1500);
    }
  }

  // Search for a product, open it, and click Add to Cart
  async searchAndAddToCart(productName) {
    await this.searchProduct(productName);
    await this.openAvailableProduct();

    const cartCountBefore = await this.getCartCount();
    const title = await this.getText(this.cartPage.productTitle).catch(() => productName);
    await this.clickElement(this.cartPage.addToCartButton);

    // Close optional warranty drawer if Amazon shows one
    if (await this.isVisible(this.cartPage.noThanksWarrantyBtn, 1200)) {
      await this.cartPage.noThanksWarrantyBtn.first().click().catch(() => { });
    }

    // Wait until Amazon confirms "Added to cart" OR header cart count increases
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

  // Go to the Shopping Cart page and wait until Cart items or Empty Cart message is rendered
  async goToCart() {
    await this.openUrl('https://www.amazon.in/gp/cart/view.html?ref_=nav_cart');
    const cartReady = this.page
      .locator('#sc-active-cart .sc-list-item[data-asin], .sc-empty-cart-header, text=/Your Amazon Cart is empty/i')
      .first();
    const loaded = await this.isVisible(cartReady, 15000);
    if (!loaded) {
      await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => null);
      await this.isVisible(cartReady, 15000);
    }
    await this.waitShort(1200);
  }

  // Get number shown on Cart icon in top header
  async getCartCount() {
    const text = await this.getText(this.cartPage.cartCountBadge).catch(() => '0');
    return Number.parseInt(text, 10) || 0;
  }

  // Get number of distinct item rows in Cart
  async getCartRowCount() {
    await this.isVisible(this.cartPage.cartItems, 8000);
    return await this.cartPage.cartItems.count();
  }

  // Get numeric Subtotal value from Cart
  async getSubtotal() {
    await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => { });
    if (!(await this.isVisible(this.cartPage.subtotalAmount, 5000))) {
      return 0;
    }
    const raw = await this.getText(this.cartPage.subtotalAmount, 3000).catch(() => '');
    return parsePrice(raw);
  }

  // Uncheck all products in Cart ("Deselect all items" or click each checked box) and wait for subtotal = 0
  async uncheckAllProducts() {
    await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => { });

    const deselectAll = this.page.getByText('Deselect all items', { exact: false }).first();
    if (await this.isVisible(deselectAll, 5000)) {
      await deselectAll.click();
      for (let w = 0; w < 8; w++) {
        await this.waitShort(600);
        if ((await this.getSubtotal()) === 0) return;
      }
    }

    const total = await this.cartPage.cartItems.count();
    for (let i = 0; i < total; i++) {
      const item = this.cartPage.cartItems.nth(i);
      const box = item.locator('input[type="checkbox"]').first();
      if (await box.isChecked().catch(() => false)) {
        const icon = item.locator('i.a-icon-checkbox, label').first();
        await icon.scrollIntoViewIfNeeded().catch(() => { });
        await icon.click({ force: true }).catch(async () => {
          await box.uncheck({ force: true });
        });
        await this.waitShort(1000);
      }
    }

    for (let w = 0; w < 6; w++) {
      if ((await this.getSubtotal()) === 0) return;
      await this.waitShort(700);
    }
  }

  // Re-check all products in Cart ("Select all items" or click each checkbox icon) and wait for subtotal > 0
  async recheckAllProducts() {
    await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => { });
    await this.isVisible(this.cartPage.cartItems, 8000);

    const selectAll = this.cartPage.selectAllLink.first();
    if (await this.isVisible(selectAll, 4000)) {
      await selectAll.click().catch(() => { });
      for (let w = 0; w < 10; w++) {
        await this.waitShort(600);
        if ((await this.getSubtotal()) > 0) return;
      }
    }

    // Fallback: click each unchecked item's visible checkbox icon (i.a-icon-checkbox)
    const total = await this.cartPage.cartItems.count();
    for (let i = 0; i < total; i++) {
      const item = this.cartPage.cartItems.nth(i);
      const box = item.locator('input[type="checkbox"]').first();
      if (!(await box.isChecked().catch(() => false))) {
        const icon = item.locator('i.a-icon-checkbox, label').first();
        await icon.scrollIntoViewIfNeeded().catch(() => { });
        await icon.click({ force: true }).catch(async () => {
          await box.check({ force: true });
        });
        await this.waitShort(1200);
      }
    }

    // Wait up to 4s for Amazon AJAX subtotal to appear after checking boxes
    for (let w = 0; w < 6; w++) {
      if ((await this.getSubtotal()) > 0) return;
      await this.waitShort(700);
    }
  }

  // Click Proceed to Buy and check if warning appears & URL stays on Cart
  async clickProceedToBuyAndCheckWarning() {
    if (await this.isVisible(this.cartPage.proceedToBuyButton, 4000)) {
      await this.cartPage.proceedToBuyButton.first().click();
      await this.waitShort(1500);
    }

    const warningVisible = await this.isVisible(this.cartPage.checkoutCautionMessage, 5000);
    const warningText = warningVisible
      ? await this.getText(this.cartPage.checkoutCautionMessage)
      : '';
    const stayedOnCart = /\/cart\//i.test(this.page.url());
    return { warningVisible, warningText, stayedOnCart };
  }

  // Increase quantity of every product in Cart by 1 (or set to targetQty)
  async increaseEachProductQuantityByOne() {
    await this.isVisible(this.cartPage.cartItems, 8000);
    const count = await this.cartPage.cartItems.count();

    for (let i = 0; i < count; i++) {
      const beforeBadge = await this.getCartCount();
      const plusBtn = this.cartPage.increaseQtyBtnAt(i);
      if (await this.isVisible(plusBtn, 5000)) {
        await plusBtn.scrollIntoViewIfNeeded().catch(() => { });
        await plusBtn.click();
      } else {
        const selectEl = this.cartPage.qtySelectAt(i);
        if ((await selectEl.count()) > 0) {
          const current = Number(await selectEl.inputValue().catch(() => '1')) || 1;
          await selectEl.selectOption(String(current + 1), { force: true });
        } else {
          continue;
        }
      }

      for (let w = 0; w < 8; w++) {
        await this.waitShort(600);
        if ((await this.getCartCount()) > beforeBadge) break;
      }
    }
  }

  // Remove all items from Cart so every test starts/ends cleanly
  async clearCart() {
    let tries = 0;
    while (tries < 25) {
      const itemsCount = await this.cartPage.cartItems.count();
      const badgeCount = await this.getCartCount();
      if (itemsCount === 0 && badgeCount === 0) break;

      if ((await this.cartPage.deleteLinks.count()) > 0) {
        await this.cartPage.deleteLinks.first().click().catch(() => { });
      } else if (itemsCount > 0) {
        const trashBtn = this.cartPage.cartItems
          .first()
          .locator('button[data-a-selector="decrement"]:visible, input[value="Delete"]:visible, a:has-text("Delete"):visible')
          .first();
        if (await this.isVisible(trashBtn, 2000)) {
          await trashBtn.click().catch(() => { });
        } else {
          break;
        }
      } else {
        // Wait briefly for header Cart badge to drop to 0 after Delete
        await this.waitShort(800);
        if ((await this.getCartCount()) === 0) break;
      }

      await this.waitShort(1400);
      tries++;
    }
  }
}

module.exports = AmazonCartActions;
