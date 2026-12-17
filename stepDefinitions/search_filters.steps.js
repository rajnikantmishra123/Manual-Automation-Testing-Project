const { Given, When, Then } = require('@cucumber/cucumber');
const { expect } = require('@playwright/test');

Given('I am on Amazon.in search results', async function () {
  await this.searchFiltersPage.actions.openSearchResults('wireless mouse');
});

When(
  'I search for {string} and filter by brand {string}',
  async function (keyword, brand) {
    await this.searchFiltersPage.actions.openSearchResults(keyword);
    await this.searchFiltersPage.actions.clickBrandFilter(brand);
  }
);

Then('the {string} filter should be active', async function (brand) {
  await this.searchFiltersPage.actions.assertFilterActive(brand, 'p_123');
});

Then('all organic search results should include {string}', async function (brand) {
  const products = await this.searchFiltersPage.actions.getOrganicProducts();
  expect(products.length).toBeGreaterThan(0);
  for (const product of products) {
    expect(product.text.toLowerCase()).toContain(brand.toLowerCase());
  }
});

When('I search for {string}', async function (keyword) {
  await this.searchFiltersPage.actions.openSearchResults(keyword);
});

When(
  'I submit the reversed price range from {int} to {int}',
  async function (minimum, maximum) {
    this.reversedPriceOutcome =
      await this.searchFiltersPage.actions.submitReversedPriceRange(minimum, maximum);
  }
);

Then('Amazon should not apply the reversed price range', async function () {
  expect(this.reversedPriceOutcome.reversedRangeApplied).toBe(false);
});

When(
  'I search for {string} and sort prices {string}',
  async function (keyword, direction) {
    const option = {
      ascending: 'price-asc-rank',
      descending: 'price-desc-rank',
    }[direction];
    if (!option) {
      throw new Error(`Unsupported price sort direction: ${direction}`);
    }
    this.priceSortAscending = direction === 'ascending';
    await this.searchFiltersPage.actions.openSearchResults(keyword);
    await this.searchFiltersPage.actions.selectPriceSort(option);
  }
);

Then('organic product prices should be sorted {string}', async function (direction) {
  const products = await this.searchFiltersPage.actions.getOrganicProducts();
  const prices = products
    .map((product) => product.price)
    .filter((price) => Number.isFinite(price));
  expect(prices.length).toBeGreaterThanOrEqual(2);
  const ascending = direction === 'ascending';
  for (let index = 1; index < prices.length; index += 1) {
    if (ascending) {
      expect(prices[index]).toBeGreaterThanOrEqual(prices[index - 1]);
    } else {
      expect(prices[index]).toBeLessThanOrEqual(prices[index - 1]);
    }
  }
});

When(
  'I apply brand {string}, price range {int} to {int}, and rating {int} stars',
  async function (brand, minimum, maximum, rating) {
    await this.searchFiltersPage.actions.clickBrandFilter(brand);
    await this.searchFiltersPage.actions.applyPriceRange(minimum, maximum);
    await this.searchFiltersPage.actions.clickRatingFilter(`${rating} Stars & Up`);
    this.filterData = { brand, minimum, maximum, rating };
  }
);

Then('the brand, price, and rating filters should remain active', async function () {
  const { brand, rating } = this.filterData;
  await this.searchFiltersPage.actions.assertFilterActive(brand, 'p_123');
  await this.searchFiltersPage.actions.assertFilterActive(
    `${rating} Stars & Up`,
    'p_72'
  );
  await this.searchFiltersPage.actions.assertFilterActive('price', 'p_36');
});

Then('all matching products should satisfy the selected filters', async function () {
  const { brand, minimum, maximum, rating } = this.filterData;
  const products = await this.searchFiltersPage.actions.getOrganicProducts();
  for (const product of products) {
    expect(product.text.toLowerCase()).toContain(brand.toLowerCase());
    if (product.price !== null) {
      expect(product.price).toBeGreaterThanOrEqual(minimum);
      expect(product.price).toBeLessThanOrEqual(maximum);
    }
    if (product.rating !== null) {
      expect(product.rating).toBeGreaterThanOrEqual(rating);
    }
  }
});

When('I filter by customer rating {string}', async function (ratingLabel) {
  await this.searchFiltersPage.actions.clickRatingFilter(ratingLabel);
});

When('I remove the {string} brand filter', async function (brand) {
  await this.searchFiltersPage.actions.removeBrandFilter(brand);
});

Then('the {string} filter should be inactive', async function (brand) {
  await this.searchFiltersPage.actions.assertFilterInactive(brand, 'p_123');
});

Then('the {string} filter should remain active', async function (label) {
  await this.searchFiltersPage.actions.assertFilterActive(label, 'p_72');
});
