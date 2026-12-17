/**
 * AmazonCartPage: Stores all element locators in one place (Page Object Model).
 */
class AmazonCartPage {
  constructor(page) {
    this.page = page;

    // 1. Homepage Static Elements
    this.amazonLogo = page.locator('#nav-logo-sprites');
    this.searchBox = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.navMenuStrip = page.locator('#nav-xshop');
    this.cartIcon = page.locator('#nav-cart');
    this.cartCountBadge = page.locator('#nav-cart-count');
    this.accountGreeting = page.locator('#nav-link-accountList-nav-line-1');

    // 2. Search Results Elements (only visible product cards)
    this.searchResults = page.locator('[data-component-type="s-search-result"]:visible');

    // 3. Product Details Page (PDP) Elements
    this.productTitle = page.locator('span#productTitle');
    this.sizeDropdown = page.locator('#native_dropdown_selected_size_name');
    this.sizeButtons = page.locator('#tp-inline-twister-dim-values-container li:not(.swatchUnavailable) button, #variation_size_name li:not(.swatchUnavailable) button');
    this.almAccordionActive = page.locator('#almAccordionRow.a-accordion-active');
    this.regularDeliveryAccordion = page.locator('#newAccordionRow_1 .a-accordion-row-a11y, #newAccordionRow_1, [id^="newAccordionRow"] .a-accordion-row-a11y').first();
    this.addToCartButton = page.locator('#add-to-cart-button:visible, input[name="submit.add-to-cart"]:visible');
    this.noThanksWarrantyBtn = page.locator('#attachSiNoCoverage input:visible, #attachSiNoCoverage:visible');

    // 4. Shopping Cart Page Elements
    this.cartHeading = page.locator('h2:has-text("Shopping Cart"):visible, h1:visible');
    this.emptyCartMessage = page.locator('text=/Your Amazon Cart is empty/i');
    this.cartItems = page.locator('#sc-active-cart .sc-list-item[data-asin]:not(.sc-list-item-removed):visible');
    this.subtotalLabel = page.locator('#sc-subtotal-label-buybox:visible, #sc-subtotal-label-activecart:visible');
    this.subtotalAmount = page.locator(
      '#sc-subtotal-amount-buybox .sc-price:visible, #sc-subtotal-amount-activecart .sc-price:visible, #sc-subtotal-amount-buybox:visible, #sc-subtotal-amount-activecart:visible'
    );
    this.proceedToBuyButton = page.locator('input[name="proceedToRetailCheckout"]:visible, #sc-buy-box-ptc-button input:visible');

    // Uncheck / Re-check / Quantity / Delete Controls
    this.deselectAllLink = page.locator('a:has-text("Deselect all items"):visible, #deselect-all:visible');
    this.selectAllLink = page.locator('a:has-text("Select all items"):visible, #select-all:visible');
    this.itemCheckboxes = page.locator('#sc-active-cart .sc-list-item[data-asin] input[type="checkbox"]');
    this.checkoutCautionMessage = page.locator(
      'text=/Please select at least one item|No items selected|select at least one item to Checkout/i'
    );
    this.deleteLinks = page.locator(
      '#sc-active-cart .sc-list-item[data-asin] input[value="Delete"]:visible, #sc-active-cart .sc-list-item[data-asin] [data-action="delete"] input:visible, #sc-active-cart .sc-list-item[data-asin] button[aria-label*="Delete"]:visible, #sc-active-cart .sc-list-item[data-asin] a:text-is("Delete"):visible'
    );
  }

  // Returns the clickable product title link for result card at index
  productLinkAt(index) {
    return this.searchResults.nth(index).locator('h2 a, a:has(h2) h2').first();
  }

  // Returns the '+' increase quantity button for a specific cart item row
  increaseQtyBtnAt(index) {
    return this.cartItems
      .nth(index)
      .locator('button[data-a-selector="increment"], [aria-label*="Increase quantity"]')
      .first();
  }

  // Returns the quantity dropdown/select for a specific cart item row (if Amazon shows dropdown instead of +)
  qtySelectAt(index) {
    return this.cartItems.nth(index).locator('select[name="quantity"]').first();
  }

  // Returns the decrement/trash button for a specific cart item row
  decrementBtnAt(index) {
    return this.cartItems.nth(index).locator('button[data-a-selector="decrement"]').first();
  }
}

module.exports = AmazonCartPage;
