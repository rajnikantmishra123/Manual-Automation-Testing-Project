 /**
 * WomensClothingPage: Stores all element locators for Amazon.in Women's Clothing flows.
 */
class WomensClothingPage {
  constructor(page) {
    this.page = page;

    // 1. Homepage & Header Static Elements
    this.amazonLogo = page.locator('#nav-logo-sprites');
    this.searchBox = page.locator('#twotabsearchtextbox:visible').first();
    this.navMenuStrip = page.locator('#nav-main:visible, #nav-xshop:visible, #nav-subnav:visible').first();
    this.cartIcon = page
      .locator('#nav-cart:visible, a[href*="/gp/cart/view.html"]:visible, #nav-cart-count-container:visible')
      .first();
    this.cartCountBadge = page.locator('#nav-cart-count');
    this.accountGreeting = page.locator('#nav-link-accountList-nav-line-1');
    this.fashionNavLink = page.locator('#nav-xshop a:has-text("Fashion")');

    // 2. Women's Clothing Category & Search Results
    this.womensCategoryHeading = page.locator('h1, h2, span.a-size-large, #departments').first();
    this.searchResults = page.locator('[data-component-type="s-search-result"]:visible');
    this.firstProductPrice = page.locator('[data-component-type="s-search-result"]:visible .a-price .a-offscreen').first();
    this.noResultsMessage = page.locator('text=/No results for|Try checking your spelling/i');

    // 3. Dynamic Sort & Filter Controls
    this.sortDropdown = page.locator('select#s-result-sort-select, span[data-action="a-dropdown-button"]:has-text("Sort by")');
    this.fourStarFilter = page.locator('#reviewsRefinements a, [aria-label*="4 Stars"], a:has-text("4 Stars & Up")').first();

    // 4. Product Details Page (PDP) Elements
    this.productTitle = page.locator('span#productTitle');
    this.sizeDropdown = page.locator('#native_dropdown_selected_size_name');
    this.sizeButtons = page.locator('#tp-inline-twister-dim-values-container li:not(.swatchUnavailable) button, #variation_size_name li:not(.swatchUnavailable) button');
    this.almAccordionActive = page.locator('#almAccordionRow.a-accordion-active');
    this.regularDeliveryAccordion = page.locator('#newAccordionRow_1 .a-accordion-row-a11y, #newAccordionRow_1, [id^="newAccordionRow"] .a-accordion-row-a11y').first();
    this.addToCartButton = page.locator('#add-to-cart-button:visible, input[name="submit.add-to-cart"]:visible');
    this.noThanksWarrantyBtn = page.locator('#attachSiNoCoverage input:visible, #attachSiNoCoverage:visible');

    // 5. Shopping Cart Cleanup Controls
    this.cartItems = page.locator('#sc-active-cart .sc-list-item[data-asin]:not(.sc-list-item-removed):visible');
    this.deleteLinks = page.locator(
      '#sc-active-cart .sc-list-item[data-asin] input[value="Delete"]:visible, #sc-active-cart .sc-list-item[data-asin] [data-action="delete"] input:visible, #sc-active-cart .sc-list-item[data-asin] button[aria-label*="Delete"]:visible, #sc-active-cart .sc-list-item[data-asin] a:text-is("Delete"):visible'
    );
  }

  productLinkAt(index) {
    return this.searchResults.nth(index).locator('h2 a, a:has(h2) h2').first();
  }
}

module.exports = WomensClothingPage;
