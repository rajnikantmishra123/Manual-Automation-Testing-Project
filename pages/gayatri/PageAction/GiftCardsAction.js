const assert = require('node:assert/strict');
const BasePage = require('../BaseClass/BasePage');
const GiftCardsObject = require('../PageObject/GiftCardsObject');

const GIFT_CARDS_STORE_URL = 'https://www.amazon.in/gift-card-store/b?ie=UTF8&node=3704982031';
const DEFAULT_GC_PDP_URL = 'https://www.amazon.in/dp/B0D7W2D1NC';

class GiftCardsAction extends BasePage {
  constructor(page, context) {
    super(page, context);
    this.obj = new GiftCardsObject(this.page, this.context);
  }

  async openGiftCardsStore() {
    await this.openAmazonHomeAndVerifyLogin();
    if (await this.obj.giftCardsNavLink.isVisible({ timeout: 4000 }).catch(() => false)) {
      await this.obj.giftCardsNavLink.click({ noWaitAfter: true });
      await this.page.waitForURL(/gift-card/i, { timeout: 10000 }).catch(() => {});
    } else {
      await this.page.goto(GIFT_CARDS_STORE_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    if (!/gift-card/i.test(this.page.url())) {
      await this.page.goto(GIFT_CARDS_STORE_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    await this.page.locator('h1, h2').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  async verifyStaticGiftCardStoreHeadings() {
    await this.openGiftCardsStore();
    const bodyText = await this.page.locator('body').innerText();
    assert.match(bodyText, /Gift Cards/i, 'Expected "Gift Cards" heading on Gift Cards Store.');
    assert.match(
      bodyText,
      /Explore popular Amazon Pay Gift Cards|Birthday/i,
      'Expected static Gift Card occasion headings.'
    );
  }

  async openGiftCardProductPage(fallbackUrl = DEFAULT_GC_PDP_URL) {
    if (!this.page.url().includes('/dp/')) {
      if (!/gift-card/i.test(this.page.url())) {
        await this.openGiftCardsStore();
      }
      const href = await this.obj.firstGiftCardProductLink.getAttribute('href').catch(() => null);
      if (href && href.includes('/dp/')) {
        await this.page.goto(new URL(href, 'https://www.amazon.in').href, {
          waitUntil: 'commit',
          timeout: 30000
        });
      } else {
        await this.page.goto(fallbackUrl, { waitUntil: 'commit', timeout: 30000 });
      }
    }

    const hasForm = await this.obj.gcOrderForm
      .waitFor({ state: 'visible', timeout: 12000 })
      .then(() => true)
      .catch(() => false);
    if (!hasForm) {
      await this.page.goto(fallbackUrl, { waitUntil: 'commit', timeout: 30000 });
      await this.obj.gcOrderForm.waitFor({ state: 'visible', timeout: 15000 });
    }
    await this.obj.amountPickerButton('1').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    await this.page.waitForLoadState('load', { timeout: 10000 }).catch(() => {});
  }

  async switchDesignAndAmountDynamically() {
    await this.openGiftCardProductPage();

    const asinBefore = await this.obj.hiddenAsinInput.getAttribute('value').catch(() => '');
    await this.obj.designThumbTwo.waitFor({ state: 'visible', timeout: 10000 });
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.obj.designThumbTwo.click();
      const changed = await this.page
        .waitForFunction(
          (prev) => {
            const el = document.querySelector('#gc-order-form-asin');
            const val = el ? el.getAttribute('value') || el.value || '' : '';
            return Boolean(val) && val !== prev;
          },
          asinBefore,
          { timeout: 2000 }
        )
        .then(() => true)
        .catch(() => false);
      if (changed) break;
      await this.page.waitForTimeout(500);
    }
    const asinAfter = await this.obj.hiddenAsinInput.getAttribute('value').catch(() => '');
    assert.notEqual(
      asinAfter,
      asinBefore,
      `Expected Gift Card design ASIN to update dynamically (was "${asinBefore}", got "${asinAfter}").`
    );

    const amountResult = await this.selectGiftCardAmount('1000', '2');
    await this.obj.emailDeliveryButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.obj.shareableDeliveryButton.waitFor({ state: 'visible', timeout: 10000 });
    return { asinBefore, asinAfter, amountResult };
  }

  async selectGiftCardAmount(expectedAmount, pickerIndex) {
    await this.openGiftCardProductPage(DEFAULT_GC_PDP_URL);
    const formattedInr = Number(expectedAmount).toLocaleString('en-IN');
    const pickerBtn = this.page
      .locator(
        `#gc-order-form button:has-text("₹${formattedInr}"), #gc-mini-picker-amount-${pickerIndex}`
      )
      .first();
    await pickerBtn.waitFor({ state: 'visible', timeout: 10000 });
    await pickerBtn.scrollIntoViewIfNeeded().catch(() => {});

    for (let attempt = 0; attempt < 3; attempt++) {
      await pickerBtn.click();
      const updated = await this.page
        .waitForFunction(
          (targetNum) => {
            const el = document.querySelector('#gc-order-form-amount');
            const raw = el ? el.getAttribute('value') || el.value || '' : '';
            const parsed = Number.parseFloat(raw.replace(/[^\d.]/g, ''));
            return Number.isFinite(parsed) && parsed === targetNum;
          },
          Number(expectedAmount),
          { timeout: 2000 }
        )
        .then(() => true)
        .catch(() => false);
      if (updated) break;
      await this.page.waitForTimeout(500);
    }

    const rawVal = (await this.obj.hiddenAmountInput.getAttribute('value').catch(() => '')) || '';
    const numericVal = Number.parseFloat(rawVal.replace(/[^\d.]/g, ''));
    assert.equal(
      numericVal,
      Number(expectedAmount),
      `Expected Gift Card amount "${expectedAmount}", got "${rawVal}".`
    );
    return { expectedAmount: String(expectedAmount), actualAmount: rawVal };
  }

  async submitGiftCardWithoutRequiredImage() {
    await this.openGiftCardProductPage(DEFAULT_GC_PDP_URL);
    await this.obj.addToCartButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.obj.addToCartButton.click();
    await this.obj.validationErrorLabels.first().waitFor({ state: 'visible', timeout: 10000 });

    const errorTexts = (await this.obj.validationErrorLabels.allInnerTexts().catch(() => []))
      .map((t) => t.trim())
      .filter(Boolean);
    const combined = errorTexts.join(' | ');
    assert.match(
      combined,
      /upload an image|required|choose|missing/i,
      `Expected validation error for missing Gift Card image, got "${combined}".`
    );
    return combined;
  }
}

module.exports = GiftCardsAction;
