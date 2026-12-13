class AmazonBrowsePage {
  constructor(page) {
    this.page = page;
    this.amazonLogo = page.locator('#nav-logo-sprites');
    this.searchBox = page.locator('#twotabsearchtextbox:visible').first();
    this.allMenu = page.locator('#nav-hamburger-menu');
    this.accountGreeting = page.locator('#nav-link-accountList-nav-line-1');
    this.menuPanel = page.locator('#hmenu-content:visible').first();
    this.searchResults = page.locator('[data-component-type="s-search-result"]:visible');
    this.refinements = page.locator('#s-refinements');
    this.categoryLinks = page.locator('#departments a:visible, #s-refinements a:visible, #leftNav a:visible');
    this.noResultsMessage = page.locator('#s-no-results, .s-no-results-result');
    this.noResultsText = page.getByText(/No results|did not match any products|could not find|didn't find/i);
    this.productTitle = page.locator('span#productTitle:visible').first();
    this.productPrice = page.locator(
      '#corePrice_feature_div .a-offscreen:visible, #priceblock_ourprice:visible, #priceblock_dealprice:visible'
    ).first();
    this.productImage = page.locator('#landingImage:visible, #imgBlkFront:visible').first();
    this.availability = page.locator('#availability:visible').first();
    this.addToCartButton = page.locator('#add-to-cart-button');
  }

  productLinkAt(index) {
    return this.searchResults.nth(index).locator('h2 a, a:has(h2)').first();
  }
}

module.exports = AmazonBrowsePage;
