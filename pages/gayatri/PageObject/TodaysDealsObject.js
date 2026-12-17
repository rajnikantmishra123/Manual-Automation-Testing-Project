const BasePage = require('../BaseClass/BasePage');

class TodaysDealsObject extends BasePage {
  constructor(page, context) {
    super(page, context);
  }

  get todaysDealsNavLink() {
    return this.page.locator('#nav-xshop a:has-text("Today\'s Deals")').first();
  }

  get dealProductCards() {
    return this.page.locator('[data-testid="product-card"]');
  }

  get noDealsMatchMessage() {
    return this.page.locator(':text-matches("We could not find a match", "i")').first();
  }

  get searchInput() {
    return this.page.locator('#twotabsearchtextbox').first();
  }

  get noResultsHeading() {
    return this.page
      .locator('#search :text-matches("No results", "i"), span:has-text("No results")')
      .first();
  }

  filterBubbleByTestId(testId) {
    return this.page.locator(`button[data-testid="${testId}"]`).first();
  }

  filterBubbleByName(categoryName) {
    return this.page
      .locator('button[data-testid^="filter-bubble-"]')
      .filter({ hasText: new RegExp(`^${categoryName}$`, 'i') })
      .first();
  }
}

module.exports = TodaysDealsObject;
