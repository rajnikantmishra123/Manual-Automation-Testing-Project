const fs = require('fs');
const path = require('path');
const { expect, test } = require('@playwright/test');
const { AmazonSearchFiltersActions } = require('../pageaction/AmazonSearchFiltersActions');

const csvPath = path.resolve(__dirname, '../testdata/SearchFilterData.csv');
const ratingLabel = '4 Stars & Up';

function parseCsvLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      fields.push(field.trim());
      field = '';
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error(`Malformed CSV row has an unclosed quote: ${line}`);
  }
  fields.push(field.trim());
  return fields;
}

function loadSearchFilterData() {
  const csv = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '').trim();
  const lines = csv.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    throw new Error('SearchFilterData.csv must include a header and at least one record.');
  }

  const headers = parseCsvLine(lines[0]);
  const requiredHeaders = ['keyword', 'brand', 'minPrice', 'maxPrice', 'rating'];
  for (const header of requiredHeaders) {
    if (!headers.includes(header)) {
      throw new Error(`SearchFilterData.csv is missing the required "${header}" column.`);
    }
  }

  return lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    if (values.length !== headers.length) {
      throw new Error(`CSV record ${index + 2} has ${values.length} values; expected ${headers.length}.`);
    }

    const record = Object.fromEntries(headers.map((header, valueIndex) => [header, values[valueIndex]]));
    const minPrice = Number(record.minPrice);
    const maxPrice = Number(record.maxPrice);
    const rating = Number(record.rating);
    if (!record.keyword || !record.brand || !Number.isFinite(minPrice)
      || !Number.isFinite(maxPrice) || minPrice > maxPrice || !Number.isFinite(rating)) {
      throw new Error(`CSV record ${index + 2} contains invalid search filter data.`);
    }

    return { ...record, minPrice, maxPrice, rating };
  });
}

test.describe('Amazon Search Filters Test Suite', () => {
  let searchFilters;

  test.beforeEach(async ({ page }) => {
    searchFilters = new AmazonSearchFiltersActions(page);
  });

  test('TS_05_TC_01 positive - filters wireless mouse results by Logitech brand', async () => {
    await searchFilters.openSearchResults('wireless mouse');
    await searchFilters.clickBrandFilter('Logitech');
    await searchFilters.assertFilterActive('Logitech', 'p_123');

    const products = await searchFilters.getOrganicProducts();
    expect(products.length, 'At least one organic Logitech result should be visible.').toBeGreaterThan(0);
    for (const product of products) {
      expect(product.text.toLowerCase()).toContain('logitech');
    }
  });

  test('TS_05_TC_02 negative - rejects a reversed headphone price range', async () => {
    await searchFilters.openSearchResults('headphones');
    const outcome = await searchFilters.submitReversedPriceRange(5000, 1000);

    expect(
      outcome.reversedRangeApplied,
      `Amazon must not apply a reversed range. URL: ${outcome.url}; validation: ${outcome.validationMessage}`
    ).toBe(false);
  });

  test('TS_05_TC_03 parameterized - sorts wireless mouse prices in both directions', async () => {
    const sortParameters = [
      { option: 'price-asc-rank', ascending: true },
      { option: 'price-desc-rank', ascending: false },
    ];

    for (const parameter of sortParameters) {
      await searchFilters.openSearchResults('wireless mouse');
      await searchFilters.selectPriceSort(parameter.option);
      const products = await searchFilters.getOrganicProducts();
      const prices = products
        .map((product) => product.price)
        .filter((price) => Number.isFinite(price));

      expect(
        prices.length,
        `At least two unambiguous organic prices are required for ${parameter.option}.`
      ).toBeGreaterThanOrEqual(2);

      for (let index = 1; index < prices.length; index += 1) {
        if (parameter.ascending) {
          expect(prices[index]).toBeGreaterThanOrEqual(prices[index - 1]);
        } else {
          expect(prices[index]).toBeLessThanOrEqual(prices[index - 1]);
        }
      }
    }
  });

  test('TS_05_TC_04 data-driven - applies CSV brand, price, and rating filters', async () => {
    for (const record of loadSearchFilterData()) {
      await searchFilters.openSearchResults(record.keyword);
      await searchFilters.clickBrandFilter(record.brand);
      await searchFilters.applyPriceRange(record.minPrice, record.maxPrice);
      await searchFilters.clickRatingFilter(`${record.rating} Stars & Up`);

      await searchFilters.assertFilterActive(record.brand, 'p_123');
      await searchFilters.assertFilterActive(`${record.rating} Stars & Up`, 'p_72');
      await searchFilters.assertFilterActive('price', 'p_36');

      const products = await searchFilters.getOrganicProducts();
      for (const product of products) {
        expect(product.text.toLowerCase()).toContain(record.brand.toLowerCase());
        if (product.price !== null) {
          expect(product.price).toBeGreaterThanOrEqual(record.minPrice);
          expect(product.price).toBeLessThanOrEqual(record.maxPrice);
        }
        if (product.rating !== null) {
          expect(product.rating).toBeGreaterThanOrEqual(record.rating);
        }
      }
    }
  });

  test('TS_05_TC_05 BDD - removes Logitech while retaining the customer rating filter', async () => {
    await searchFilters.openSearchResults('wireless mouse');
    await searchFilters.clickBrandFilter('Logitech');
    await searchFilters.clickRatingFilter(ratingLabel);
    await searchFilters.assertFilterActive('Logitech', 'p_123');
    await searchFilters.assertFilterActive(ratingLabel, 'p_72');

    await searchFilters.removeBrandFilter('Logitech');
    await searchFilters.assertFilterInactive('Logitech', 'p_123');
    await searchFilters.assertFilterActive(ratingLabel, 'p_72');

    const products = await searchFilters.getOrganicProducts();
    for (const product of products) {
      if (product.rating !== null) {
        expect(product.rating).toBeGreaterThanOrEqual(4);
      }
    }
  });
});
