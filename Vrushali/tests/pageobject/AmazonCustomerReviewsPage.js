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

class AmazonCustomerReviewsPage {
  constructor(page) {
    this.page = page;
    this.homeUrl = 'https://www.amazon.in/';
    this.searchBox = page.locator('#twotabsearchtextbox');
    this.searchButton = page.locator('#nav-search-submit-button');
    this.searchContainer = page.locator('#search');
    this.searchResults = page.locator(
      '#search div[data-component-type="s-search-result"]'
    );
    this.noResultsMessages = page.getByRole('heading', {
      name: /no results for your search query|did not match any products/i,
    });
    this.reviewPageHeading = page.getByRole('heading', {
      name: 'Customer reviews',
      exact: true,
    });
    this.reviewList = page.getByRole('region', { name: 'Customer review list' });
    this.reviewStars = this.reviewList.getByRole('img', {
      name: /^\d+(?:\.\d+)? out of 5 stars$/i,
    });
    this.emptyReviewState = this.reviewList.getByText(
      /sorry, no reviews match your current selections|no customer reviews|no reviews/i
    );
    this.sortSelect = page.locator(
      '#sort-order-dropdown, select[name="sortBy"]'
    );
    this.humanVerification = page.getByRole('heading', {
      name: /confirm you are human/i,
    });
  }

  getResultTitle(result) {
    return result.locator('h2 a').first();
  }

  getResultReviewLink(result) {
    return result.locator(
      'a[href*="customerReviews"], a[href*="product-reviews"]'
    ).first();
  }

  getStarFilter(star) {
    const starName = {
      1: 'one_star',
      3: 'three_star',
      5: 'five_star',
    }[star];
    if (!starName) {
      throw new Error(`Unsupported review star filter: ${star}`);
    }
    const label = xpathLiteral(`filterByStar=${starName}`);
    return this.page.locator(`xpath=//a[contains(@href,${label})]`).first();
  }
}

module.exports = { AmazonCustomerReviewsPage };
