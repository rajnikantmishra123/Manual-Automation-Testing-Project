class AudiblePage {
  constructor(page) {
    this.page = page;
    this.amazonLogo = page.locator('#nav-logo-sprites');
    this.searchBox = page.locator('#twotabsearchtextbox');
    this.searchCategory = page.locator('#searchDropdownBox');
    this.accountGreeting = page.locator('#nav-link-accountList-nav-line-1');
    this.audibleHeading = page.getByText('Give flight to your imagination', { exact: true });
    this.searchResults = page.locator('[data-component-type="s-search-result"]:visible');
    this.sortDropdown = page.locator('#s-result-sort-select');
    this.firstProductTitle = this.searchResults.first().locator('a.s-link-style.a-text-normal[href*="/dp/"]').first();
    this.firstProductLink = this.firstProductTitle;
    this.productTitle = page.locator('#productTitle');
    this.noResultsMessage = page.locator('text=/No results for|did not match any products|Try checking your spelling/i');
  }
}

module.exports = AudiblePage;
