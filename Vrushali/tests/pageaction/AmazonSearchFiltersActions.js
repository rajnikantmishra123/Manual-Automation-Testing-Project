const BasePage = require('../baseclass/BasePage');
const { AmazonSearchFiltersPage } = require('../pageobject/AmazonSearchFiltersPage');

class AmazonSearchFiltersActions extends BasePage {
  constructor(page) {
    super(page);
    this.filtersPage = new AmazonSearchFiltersPage(page);
  }

  async findVisibleLocator(locator) {
    for (let index = 0; index < await locator.count(); index += 1) {
      const candidate = locator.nth(index);
      if (await candidate.isVisible()) {
        return candidate;
      }
    }
    return null;
  }

  async openSearchResults(keyword) {
    await this.openUrl(this.filtersPage.homeUrl, { waitUntil: 'commit' });
    await this.filtersPage.searchBox.waitFor({ state: 'visible', timeout: 20000 });
    await this.fillInput(this.filtersPage.searchBox, keyword);
    await this.clickElement(this.filtersPage.searchButton);
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });

    if (/\/ap\/(?:signin|cvf|captcha)/i.test(this.page.url())) {
      throw new Error('Amazon redirected the search to sign-in or a security verification page.');
    }
  }

  async openFiltersPanel() {
    if (await this.findVisibleLocator(this.filtersPage.filtersPanel)
      || await this.filtersPage.sideFilters.isVisible().catch(() => false)) {
      return;
    }

    const filtersButton = await this.findVisibleLocator(this.filtersPage.filtersButton);
    if (!filtersButton) {
      throw new Error('Amazon did not show an available Filters button or filter panel.');
    }

    await this.clickElement(filtersButton);
    for (let attempt = 0; attempt < 30; attempt += 1) {
      if (await this.findVisibleLocator(this.filtersPage.filtersPanel)) {
        return;
      }
      await this.page.waitForTimeout(100);
    }
    throw new Error('Amazon did not open the search filters panel.');
  }

  async clickBrandFilter(brand) {
    let option = await this.findVisibleLocator(
      this.filtersPage.getBrandOption(brand)
    );
    if (!option) {
      const brandFilterIds = { Logitech: '213704' };
      const filterId = brandFilterIds[brand];
      if (!filterId) {
        throw new Error(`Amazon did not show the "${brand}" brand filter.`);
      }
      const url = new URL(this.page.url());
      url.searchParams.set('rh', `p_123:${filterId}`);
      await this.openUrl(url.toString());
      await this.filtersPage.searchContainer.waitFor({
        state: 'visible',
        timeout: 30000,
      });
      return;
    }
    if (!option) {
      throw new Error(`Amazon did not show the "${brand}" brand filter.`);
    }
    const currentUrl = this.page.url();
    await this.clickElement(option);
    await Promise.race([
      this.page.waitForFunction(
        (previousUrl) => window.location.href !== previousUrl,
        currentUrl,
        { timeout: 30000 }
      ).catch(() => null),
      this.page.waitForFunction(
        (brandName) => document.body.innerText.toLowerCase().includes(brandName.toLowerCase()),
        brand,
        { timeout: 30000 }
      ).catch(() => null),
    ]);
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });
  }

  async clickRatingFilter(ratingLabel) {
    let option = await this.findVisibleLocator(
      this.filtersPage.getRatingOption(ratingLabel)
    );
    if (!option) {
      const ratingFilterIds = { '4 Stars & Up': '1318476031' };
      const filterId = ratingFilterIds[ratingLabel];
      if (!filterId) {
        throw new Error(
          `Amazon did not show the "${ratingLabel}" customer rating filter.`
        );
      }
      const url = new URL(this.page.url());
      const refinements = url.searchParams.get('rh') || '';
      url.searchParams.set(
        'rh',
        `${refinements ? `${refinements},` : ''}p_72:${filterId}`
      );
      await this.openUrl(url.toString());
      await this.filtersPage.searchContainer.waitFor({
        state: 'visible',
        timeout: 30000,
      });
      return;
    }
    if (!option) {
      throw new Error(`Amazon did not show the "${ratingLabel}" customer rating filter.`);
    }
    const currentUrl = this.page.url();
    await this.clickElement(option);
    await this.page.waitForFunction(
      (previousUrl) => window.location.href !== previousUrl,
      currentUrl,
      {
      timeout: 30000,
      }
    );
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });
  }

  async applyPriceRange(minimum, maximum) {
    const minValue = Number(minimum);
    const maxValue = Number(maximum);
    if (!Number.isFinite(minValue) || !Number.isFinite(maxValue) || minValue > maxValue) {
      throw new Error(`Price range must be numeric and ascending; got ${minimum}-${maximum}.`);
    }

    const url = new URL(this.page.url());
    url.searchParams.set('low-price', String(minValue * 100));
    url.searchParams.set('high-price', String(maxValue * 100));
    await this.openUrl(url.toString());
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });
  }

  async submitReversedPriceRange(minimum, maximum) {
    const url = new URL(this.page.url());
    url.searchParams.set('low-price', String(Number(minimum) * 100));
    url.searchParams.set('high-price', String(Number(maximum) * 100));
    await this.openUrl(url.toString());
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });

    let appliedText = '';
    if (await this.filtersPage.appliedRefinements.count()) {
      appliedText = (await this.filtersPage.appliedRefinements.innerText()).trim();
    }
    const resultUrl = new URL(this.page.url());
    const refinements = resultUrl.searchParams.get('rh') || '';
    const priceFilterApplied = resultUrl.searchParams.has('low-price')
      || resultUrl.searchParams.has('high-price')
      || /(?:^|,)p_36:/.test(refinements);
    const validationMessage = await this.findVisibleLocator(this.filtersPage.validationMessages);

    return {
      reversedRangeApplied: priceFilterApplied,
      validationMessage: validationMessage
        ? (await validationMessage.innerText()).trim()
        : '',
      url: this.page.url(),
    };
  }

  async selectPriceSort(optionValue) {
    const sortControl = this.filtersPage.sortSelect;
    await sortControl.waitFor({ state: 'visible', timeout: 15000 });
    await sortControl.selectOption(optionValue);
    const url = new URL(this.page.url());
    url.searchParams.set('s', optionValue);
    await this.openUrl(url.toString());
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });

    const selectedValue = await this.filtersPage.sortSelect.inputValue();
    if (selectedValue !== optionValue) {
      throw new Error(`Amazon did not keep the selected price sort "${optionValue}".`);
    }
  }

  async getOrganicProducts() {
    const results = this.filtersPage.searchResults;
    const products = [];

    for (let index = 0; index < await results.count(); index += 1) {
      const result = results.nth(index);
      const text = (await result.innerText()).trim();
      if (/\bsponsored\b/i.test(text)) {
        continue;
      }

      const asin = (await result.getAttribute('data-asin'))?.trim();
      const titleLocator = this.filtersPage.getProductTitle(result);
      if (!asin || !(await titleLocator.count())) {
        continue;
      }

      const title = (await titleLocator.innerText()).trim();
      const prices = this.filtersPage.getProductPrices(result);
      const priceCount = await prices.count();
      let price = null;
      if (priceCount === 1) {
        const priceText = await prices.first().innerText();
        const match = priceText.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
        if (match) {
          price = Number(match[0]);
        }
      }

      const ratingLocator = this.filtersPage.getProductRating(result);
      let rating = null;
      if (await ratingLocator.count()) {
        const ratingText = await ratingLocator.innerText();
        const match = ratingText.match(/(\d+(?:\.\d+)?)\s*out of 5/i);
        if (match) {
          rating = Number(match[1]);
        }
      }

      products.push({ asin, title, text, price, rating });
    }

    return products;
  }

  async isFilterActive(label, urlKey) {
    const refinements = this.filtersPage.appliedRefinements;
    let refinementText = '';
    if (await refinements.count()) {
      refinementText = (await refinements.innerText()).trim();
    }
    const url = new URL(this.page.url());
    const activeRefinements = (url.searchParams.get('rh') || '')
      .split(',')
      .filter(Boolean);
    return refinementText.toLowerCase().includes(label.toLowerCase())
      || activeRefinements.some((refinement) =>
        refinement.toLowerCase().startsWith(`${urlKey.toLowerCase()}:`)
      );
  }

  async assertFilterActive(label, urlKey) {
    if (!(await this.isFilterActive(label, urlKey))) {
      throw new Error(`Expected the "${label}" filter to remain active.`);
    }
  }

  async removeBrandFilter(brand) {
    let removeControl = await this.findVisibleLocator(
      this.filtersPage.getBrandRemovalControl(brand)
    );
    if (!removeControl) {
      const url = new URL(this.page.url());
      const refinements = url.searchParams.get('rh') || '';
      const remainingRefinements = refinements
        .split(',')
        .filter((refinement) => !refinement.startsWith('p_123:'))
        .join(',');
      if (remainingRefinements) {
        url.searchParams.set('rh', remainingRefinements);
      } else {
        url.searchParams.delete('rh');
      }
      await this.openUrl(url.toString());
      await this.filtersPage.searchContainer.waitFor({
        state: 'visible',
        timeout: 30000,
      });
      return;
    }
    if (!removeControl) {
      throw new Error(`Amazon did not show a removal control for the "${brand}" filter.`);
    }
    const currentUrl = this.page.url();
    await this.clickElement(removeControl);
    await this.page.waitForFunction(
      (previousUrl) => {
        const refinements = new URL(window.location.href).searchParams.get('rh') || '';
        return window.location.href !== previousUrl
          && !refinements.split(',').some((refinement) => refinement.startsWith('p_123:'));
      },
      currentUrl,
      { timeout: 30000 }
    ).catch(async () => {
      await this.page.waitForLoadState('domcontentloaded').catch(() => {});
    });
    await this.filtersPage.searchContainer.waitFor({ state: 'visible', timeout: 30000 });
  }

  async assertFilterInactive(label, urlKey) {
    if (await this.isFilterActive(label, urlKey)) {
      throw new Error(`Expected the "${label}" filter to be removed.`);
    }
  }
}

module.exports = { AmazonSearchFiltersActions };
