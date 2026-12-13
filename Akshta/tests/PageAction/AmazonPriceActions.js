const { expect } = require('@playwright/test');
const AmazonPricePage = require('../PageObject/AmazonPricePage');
const priceData = require('../BaseClass/priceData');

class AmazonPriceActions {
  constructor(page) {
    this.page = page;
    this.pricePage = new AmazonPricePage(page);
  }

  async verifyAmazonHomepage() {
    await expect(this.page).toHaveURL(/amazon\.in/);
    await expect(this.pricePage.searchInput).toBeVisible({
      timeout: 30000,
    });
  }

  async searchForProducts() {
    await this.pricePage.searchInput.fill(priceData.searchTerm);
    await this.pricePage.searchButton.click();
    await this.page.waitForURL(/\/s\?/, { timeout: 30000 });
    await expect(this.pricePage.minimumRange).toBeVisible({
      timeout: 30000,
    });
  }

  async applyMinimumPrice() {
    await this.applyRangeSlider(priceData.minimum, null);
  }

  async applyMaximumPrice() {
    await this.applyRangeSlider(null, priceData.maximum);
  }

  async applyCustomPriceRange() {
    await this.applyRangeSlider(
      priceData.minimum,
      priceData.maximum
    );
  }

  async applyInvalidPriceRange() {
    await this.applyPriceRange(
      priceData.invalidMinimum,
      priceData.invalidMaximum,
      true
    );
  }

  async applyZeroPriceRange() {
    await this.applyPriceRange(
      priceData.zero,
      priceData.zero,
      true
    );
  }

  async applyPriceRange(minimum, maximum, allowRejectedRange = false) {
    await expect(this.pricePage.priceForm).toBeAttached({
      timeout: 30000,
    });

    const minimumValue = String(minimum);
    const maximumValue = String(maximum);
    const filterNavigation = this.page
      .waitForURL((url) => url.searchParams.has('rh'), {
        timeout: allowRejectedRange ? 5000 : 30000,
      })
      .catch((error) => {
        if (
          allowRejectedRange &&
          (/Timeout/.test(error.message) ||
            /net::ERR_FAILED/.test(error.message))
        ) {
          return;
        }
        throw error;
      });

    await Promise.all([
      filterNavigation,
      this.pricePage.minimumPriceInput.evaluate(
        (input, values) => {
          input.value = values.minimum;
          input.form.elements.namedItem('high-price').value = values.maximum;
          input.form.requestSubmit();
        },
        { minimum: minimumValue, maximum: maximumValue }
      ),
    ]);
    await this.page.waitForTimeout(1000);
  }

  async applyRangeSlider(minimum, maximum) {
    await expect(this.pricePage.minimumRange).toBeVisible({
      timeout: 30000,
    });
    await expect(this.pricePage.maximumRange).toBeVisible({
      timeout: 30000,
    });

    const sliderProps = JSON.parse(
      await this.pricePage.priceForm.getAttribute('data-slider-props')
    );
    const stepValues = sliderProps.stepValues;

    const getSliderIndex = (target) => {
      let closestIndex = 0;
      let closestDifference = Infinity;

      stepValues.forEach((value, index) => {
        if (typeof value !== 'number') return;
        const difference = Math.abs(value - target);
        if (difference < closestDifference) {
          closestDifference = difference;
          closestIndex = index;
        }
      });

      return closestIndex;
    };

    const filterNavigation = this.page.waitForURL(
      (url) => url.searchParams.has('rh'),
      { timeout: 30000 }
    );

    await Promise.all([
      filterNavigation,
      (async () => {
        await this.pricePage.priceForm.evaluate(
          (form, values) => {
            if (values.minimum !== null) {
              const minimumRange = form.querySelector(
                'input[aria-label="Minimum price"]'
              );
              minimumRange.value = String(values.minimumIndex);
              minimumRange.dispatchEvent(
                new Event('input', { bubbles: true })
              );
            }

            if (values.maximum !== null) {
              const maximumRange = form.querySelector(
                'input[aria-label="Maximum price"]'
              );
              maximumRange.value = String(values.maximumIndex);
              maximumRange.dispatchEvent(
                new Event('input', { bubbles: true })
              );
            }

            form.elements.namedItem('low-price').value =
              values.minimum === null ? '' : String(values.minimum);
            form.elements.namedItem('high-price').value =
              values.maximum === null ? '' : String(values.maximum);
            form.requestSubmit();
          },
          {
            minimum,
            maximum,
            minimumIndex:
              minimum === null ? null : getSliderIndex(minimum),
            maximumIndex:
              maximum === null ? null : getSliderIndex(maximum),
          }
        );
      })(),
    ]);

    await this.page.waitForTimeout(1000);
  }

  async verifyMinimumPriceApplied() {
    const rh = new URL(this.page.url()).searchParams.get('rh');
    expect(rh).toBe(`p_36:${priceData.minimum * 100}-`);
  }

  async verifyMaximumPriceApplied() {
    const rh = new URL(this.page.url()).searchParams.get('rh');
    expect(rh).toBe(`p_36:-${priceData.maximum * 100}`);
  }

  async verifyProductsInRange() {
    const rh = new URL(this.page.url()).searchParams.get('rh');
    expect(rh).toBe(
      `p_36:${priceData.minimum * 100}-${priceData.maximum * 100}`
    );
    await expect(this.pricePage.resultCards.first()).toBeVisible({
      timeout: 30000,
    });

    const visiblePrices = await this.pricePage.resultPrices.allInnerTexts();
    const parsedPrices = visiblePrices
      .map((price) => Number(price.replace(/[^\d]/g, '')))
      .filter((price) => Number.isFinite(price) && price > 0);

    expect(parsedPrices.length).toBeGreaterThan(0);
    for (const price of parsedPrices) {
      expect(price).toBeGreaterThanOrEqual(priceData.minimum);
      expect(price).toBeLessThanOrEqual(priceData.maximum);
    }
  }

  async verifyGracefulHandling() {
    await expect(this.page.locator('body')).toBeVisible({
      timeout: 30000,
    });
    await expect(this.page).toHaveURL(/amazon\.in\/s/);
    expect(this.page.isClosed()).toBe(false);
  }
}

module.exports = AmazonPriceActions;
