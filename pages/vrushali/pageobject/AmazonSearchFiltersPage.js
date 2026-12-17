function xpathLiteral(value) {
  if (!value.includes("'")) {
    return `'${value}'`;
  }
  if (!value.includes('"')) {
    return `"${value}"`;
  }

  const parts = value.split("'");
  const literals = [];
  for (let index = 0; index < parts.length; index += 1) {
    if (parts[index]) {
      literals.push(`'${parts[index]}'`);
    }
    if (index < parts.length - 1) {
      literals.push(`"'"`);
    }
  }
  return `concat(${literals.join(',')})`;
}

class AmazonSearchFiltersPage {
  constructor(page) {
    this.page = page;
    this.homeUrl = 'https://www.amazon.in/';
    this.searchBox = page.locator('xpath=//*[@id="twotabsearchtextbox"]');
    this.searchButton = page.locator('xpath=//*[@id="nav-search-submit-button"]');
    this.searchContainer = page.locator('xpath=//*[@id="search"]');
    this.filtersButton = page.locator('xpath=//*[@id="s-all-filters-announce"]');
    this.filtersPanel = page.getByRole('dialog').filter({ hasText: 'Filters' });
    this.sideFilters = page.locator('#s-refinements');
    this.searchResults = page.locator(
      'xpath=//*[@id="search"]//div[@data-component-type="s-search-result"][@data-asin]'
    );
    this.appliedRefinements = page.locator('xpath=//*[@id="s-refinements-a11y-summary"]');
    this.sortSelect = page.locator('xpath=//*[@id="s-result-sort-select"]');
    this.validationMessages = page.locator(
      'xpath=//*[@id="priceRefinements"]//*[@role="alert"] | //*[@id="priceRefinements"]//*[contains(@class,"error")]'
    );
  }

  getBrandOption(brand) {
    const optionLabel = xpathLiteral(`Apply the filter ${brand} to narrow results`);
    return this.page.locator(
      `xpath=//a[contains(@aria-label,${optionLabel})]`
    );
  }

  getRatingOption(ratingLabel) {
    const optionLabel = xpathLiteral(`Apply the filter ${ratingLabel} to narrow results`);
    return this.page.locator(
      `xpath=//a[contains(@aria-label,${optionLabel})]`
    );
  }

  getBrandRemovalControl(brand) {
    const removalLabel = xpathLiteral(`Remove the filter ${brand}`);
    return this.page.locator(
      `xpath=//a[contains(@aria-label,${removalLabel})]`
    );
  }

  getProductTitle(result) {
    return result.locator('xpath=.//h2').first();
  }

  getProductPrices(result) {
    return result.locator(
      'xpath=.//span[contains(@class,"a-price") and not(contains(@class,"a-text-price"))]//span[contains(@class,"a-offscreen")]'
    );
  }

  getProductRating(result) {
    return result.locator('xpath=.//span[contains(@class,"a-icon-alt")]').first();
  }

}

module.exports = { AmazonSearchFiltersPage };
