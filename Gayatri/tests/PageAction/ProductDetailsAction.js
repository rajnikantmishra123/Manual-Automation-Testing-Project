const assert = require('node:assert/strict');
const BasePage = require('../BaseClass/BasePage');
const ProductDetailsObject = require('../PageObject/ProductDetailsObject');
const { AMAZON_HOME_URL } = require('../BaseClass/save-session');

class ProductDetailsAction extends BasePage {
  constructor(page, context) {
    super(page, context);
    this.obj = new ProductDetailsObject(this.page, this.context);
    this.searchResultsPage = null;
    this.appliedPincodes = new Set();
  }

  syncPageObjects() {
    this.obj = new ProductDetailsObject(this.page, this.context);
  }

  async openAmazonHomeAndVerifyLogin() {
    if (!this.page.url().includes('amazon.in')) {
      await this.openUrl(AMAZON_HOME_URL);
    }
    await this.obj.accountGreeting.waitFor({ state: 'visible', timeout: 20000 });
    const greetingText = (await this.obj.accountGreeting.innerText()).trim();
    assert.doesNotMatch(
      greetingText,
      /sign in/i,
      `User is not logged in. Account greeting showed "${greetingText}". Run "npm run login" first.`
    );
  }

  async searchProduct(productKeyword) {
    await this.obj.searchInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.safeFill(this.obj.searchInput, productKeyword);
    const prevUrl = this.page.url();
    await this.obj.searchSubmitButton.click({ noWaitAfter: true, timeout: 8000 }).catch(async () => {
      await this.obj.searchInput.press('Enter', { noWaitAfter: true, timeout: 5000 }).catch(() => {});
    });
    let navigated = await this.page
      .waitForFunction((old) => window.location.href !== old, prevUrl, { timeout: 8000 })
      .then(() => true)
      .catch(() => false);
    if (!navigated) {
      await this.page
        .goto(`https://www.amazon.in/s?k=${encodeURIComponent(productKeyword)}`, {
          waitUntil: 'commit',
          timeout: 30000
        })
        .catch(() => {});
    }
    const appeared = await this.obj.searchResultCards
      .first()
      .waitFor({ state: 'visible', timeout: 35000 })
      .then(() => true)
      .catch(() => false);
    if (!appeared) {
      await this.page
        .goto(`https://www.amazon.in/s?k=${encodeURIComponent(productKeyword)}`, {
          waitUntil: 'commit',
          timeout: 30000
        })
        .catch(() => {});
      await this.obj.searchResultCards.first().waitFor({ state: 'visible', timeout: 35000 });
    }
    this.searchResultsPage = this.page;
  }

  async openProductFromSearchResults() {
    // Score all visible search cards in one fast DOM pass so we open the best organic product on the 1st click.
    const rankedAsins = await this.page.evaluate(() => {
      const cards = Array.from(
        document.querySelectorAll('div[data-component-type="s-search-result"][data-asin]')
      ).slice(0, 15);

      return cards
        .map((card, index) => {
          const asin = card.getAttribute('data-asin') || '';
          if (!asin) return null;
          const text = (card.innerText || '').toLowerCase();
          const titleLink =
            card.querySelector('a:has(h2), h2 a, a.a-link-normal.s-line-clamp-2, a.a-link-normal.s-link-style.a-text-normal');
          if (!titleLink) return null;

          const isSponsored =
            text.includes('sponsored') || Boolean(card.querySelector('.puis-sponsored-label-text'));
          const isUnavailable = text.includes('currently unavailable');
          const isPhoneLike = /iphone|apple|smartphone|\bgb\b/i.test(text);
          const isAccessory = /\b(case|cover|tempered|glass|charger|cable|adapter|protector|skin|stand|holder)\b/i.test(text);
          const hasSwatch = Boolean(
            card.querySelector('.s-color-swatch-container, [data-component-type="s-color-swatch"], a[aria-label*="Color"], span[data-action="s-swatch-select"]') ||
            card.querySelectorAll('a[href*="/dp/"] span.a-size-base').length > 0 && card.querySelectorAll('ul[aria-label] li, .a-spacing-top-mini span[style*="background"]').length > 1
          );
          const hasAddToCartOnCard =
            text.includes('add to cart') ||
            Boolean(card.querySelector('button[name="submit.addToCart"], .puis-atcb-add-container button'));
          const hasPrice = Boolean(card.querySelector('.a-price .a-offscreen'));

          const score =
            (hasPrice ? 35 : 0) +
            (hasAddToCartOnCard ? 30 : 0) +
            (hasSwatch ? 20 : 0) +
            (isPhoneLike ? 15 : 0) +
            (!isAccessory ? 15 : 0) +
            (!isSponsored ? 10 : 0) -
            (isUnavailable ? 50 : 0);

          return { asin, index, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score);
    });

    assert.ok(rankedAsins.length > 0, 'No product search results found on Amazon.in.');
    const searchUrl = this.searchResultsPage.url();

    for (const candidate of rankedAsins.slice(0, 6)) {
      this.page = this.searchResultsPage;
      if (!this.page.url().includes('/s?')) {
        await this.page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
      }
      this.syncPageObjects();
      const card = this.page
        .locator(`div[data-component-type="s-search-result"][data-asin="${candidate.asin}"]`)
        .first();
      const link = card
        .locator('h2 a:not([aria-hidden="true"]), a:has(h2):not([aria-hidden="true"])')
        .first();

      if (await link.isVisible().catch(() => false)) {
        try {
          await this.clickAndSwitchIfNewTab(link, 8000);
        } catch {
          // Fall through to direct /dp/<asin> navigation if Amazon's card overlay intercepts click.
        }
        this.syncPageObjects();
      }

      // If clicking didn't land on a /dp/ product page, navigate directly to /dp/<ASIN>.
      if (!/\/dp\//i.test(this.page.url())) {
        await this.page
          .goto(`https://www.amazon.in/dp/${candidate.asin}`, {
            waitUntil: 'domcontentloaded',
            timeout: 20000
          })
          .catch(() => {});
        this.syncPageObjects();
      } else {
        await this.page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
      }

      const hasTitle = await this.obj.productTitle
        .waitFor({ state: 'visible', timeout: 12000 })
        .then(() => true)
        .catch(() => false);
      if (!hasTitle) {
        if (this.page !== this.searchResultsPage) {
          await this.page.close().catch(() => {});
          this.page = this.searchResultsPage;
          this.syncPageObjects();
        } else if (this.page.url() !== searchUrl) {
          await this.page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
        }
        continue;
      }

      const hasAddToCart = await this.ensureAddToCartVisible();
      if (hasAddToCart) {
        return;
      }

      if (this.page !== this.searchResultsPage) {
        await this.page.close().catch(() => {});
        this.page = this.searchResultsPage;
        this.syncPageObjects();
      } else if (this.page.url() !== searchUrl) {
        await this.page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
      }
    }

    assert.ok(
      await this.obj.productTitle.isVisible().catch(() => false),
      'Could not open a product details page from search results.'
    );
  }

  async ensureAddToCartVisible() {
    await Promise.race([
      this.obj.addToCartButton.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {}),
      this.obj.withoutExchangeAccordion.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {})
    ]);
    if (await this.obj.addToCartButton.isVisible().catch(() => false)) {
      return true;
    }
    if (await this.obj.withoutExchangeAccordion.isVisible().catch(() => false)) {
      await this.obj.withoutExchangeAccordion.click({ timeout: 3000 }).catch(() => {});
    }
    return this.obj.addToCartButton
      .waitFor({ state: 'visible', timeout: 4000 })
      .then(() => true)
      .catch(() => false);
  }

  async verifyProductPageWithAddToCart() {
    await this.obj.productTitle.waitFor({ state: 'visible', timeout: 20000 });
    const visible = await this.ensureAddToCartVisible();
    assert.equal(visible, true, 'Expected Add to Cart button to be visible on product page.');
  }

  async countVariantSwatches() {
    const colorCount = await this.obj.colorSwatchItems.count().catch(() => 0);
    const sizeCount = await this.obj.sizeSwatchItems.count().catch(() => 0);
    const styleCount = await this.obj.styleSwatchItems.count().catch(() => 0);
    return Math.max(colorCount, sizeCount, styleCount);
  }

  async readProductDynamicState() {
    return this.page.evaluate((priceSelectors) => {
      let price = '';
      for (const sel of priceSelectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText && el.innerText.trim()) {
          price = el.innerText.trim();
          break;
        }
      }
      const img = document.querySelector('#landingImage, #imgTagWrapperId img');
      const colorEl = document.querySelector(
        '#variation_color_name .selection, #inline-twister-expanded-dimension-text-color_name'
      );
      const sizeEl = document.querySelector(
        '#variation_size_name .selection, #inline-twister-expanded-dimension-text-size_name'
      );
      const titleEl = document.querySelector('span#productTitle');
      return {
        price,
        imageSrc: (img?.getAttribute('src') || '').trim(),
        selectedColor: (colorEl?.innerText || '').trim(),
        selectedSize: (sizeEl?.innerText || '').trim(),
        title: (titleEl?.innerText || '').trim(),
        url: window.location.href
      };
    }, this.obj.priceSelectors);
  }

  async switchVariant(preferredTarget = 'Blue') {
    const groups = [
      this.obj.colorSwatchItems,
      this.obj.sizeSwatchItems,
      this.obj.styleSwatchItems
    ];

    const before = await this.readProductDynamicState();

    // First look for an option matching preferredTarget (e.g., Blue), otherwise pick first available unselected option.
    for (const group of groups) {
      const options = await group
        .evaluateAll((els) =>
          els
            .map((el, idx) => {
              const text = [
                el.innerText,
                el.getAttribute('title'),
                el.getAttribute('aria-label'),
                el.querySelector('img')?.getAttribute('alt')
              ]
                .filter(Boolean)
                .join(' ');
              const selected =
                el.getAttribute('data-initiallyselected') === 'true' ||
                el.getAttribute('aria-checked') === 'true' ||
                el.querySelector('[aria-checked="true"]') !== null ||
                el.querySelector('.a-button-selected') !== null ||
                /\bswatchSelect\b/.test(el.className);
              const unavailable =
                el.getAttribute('data-initiallyunavailable') === 'true' ||
                /swatchUnavailable|swatch-unavailable|a-button-unavailable/.test(el.className) ||
                el.querySelector('.a-button-unavailable') !== null;
              return { idx, text, selected, unavailable };
            })
            .filter((item) => !item.selected && !item.unavailable)
        )
        .catch(() => []);

      if (options.length === 0) continue;

      const preferredMatch = options.find((opt) =>
        new RegExp(preferredTarget, 'i').test(opt.text)
      );
      const chosen = preferredMatch || options[0];
      const targetLocator = group.nth(chosen.idx);

      await targetLocator
        .evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' }))
        .catch(() => {});

      const safeSwatchClick = async () => {
        try {
          await targetLocator.click({ noWaitAfter: true, timeout: 12000 });
        } catch {
          const inner = targetLocator.locator('input, button, a, .a-button-text').first();
          await inner.click({ force: true, noWaitAfter: true, timeout: 8000 }).catch(async () => {
            await targetLocator.evaluate((el) => {
              const clickable = el.querySelector('input, button, a') || el;
              clickable.click();
            });
          });
        }
      };

      const pageLoadLink = targetLocator.locator('a.page-load-link');
      if ((await pageLoadLink.count().catch(() => 0)) > 0) {
        await Promise.all([
          this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {}),
          safeSwatchClick()
        ]);
      } else {
        await safeSwatchClick();
      }

      // Wait immediately until image, price, color, size, or URL changes (fast AJAX check).
      await this.page
        .waitForFunction(
          ({ prev, priceSelectors }) => {
            let curPrice = '';
            for (const sel of priceSelectors) {
              const el = document.querySelector(sel);
              if (el && el.innerText && el.innerText.trim()) {
                curPrice = el.innerText.trim();
                break;
              }
            }
            const curImg = (
              document.querySelector('#landingImage, #imgTagWrapperId img')?.getAttribute('src') || ''
            ).trim();
            const curColor = (
              document.querySelector(
                '#variation_color_name .selection, #inline-twister-expanded-dimension-text-color_name'
              )?.innerText || ''
            ).trim();
            const curSize = (
              document.querySelector(
                '#variation_size_name .selection, #inline-twister-expanded-dimension-text-size_name'
              )?.innerText || ''
            ).trim();
            return (
              curImg !== prev.imageSrc ||
              curPrice !== prev.price ||
              curColor !== prev.selectedColor ||
              curSize !== prev.selectedSize ||
              window.location.href !== prev.url
            );
          },
          { prev: before, priceSelectors: this.obj.priceSelectors },
          { timeout: 8000 }
        )
        .catch(() => {});

      await this.obj.productTitle.waitFor({ state: 'visible', timeout: 15000 });
      const after = await this.readProductDynamicState();

      const updated =
        before.imageSrc !== after.imageSrc ||
        before.price !== after.price ||
        before.selectedColor !== after.selectedColor ||
        before.selectedSize !== after.selectedSize ||
        before.url !== after.url;

      assert.equal(
        updated,
        true,
        `Product image/price/variant did not update after clicking option "${chosen.text}".`
      );
      return { before, after, chosenOption: chosen.text };
    }

    throw new Error('No available alternate Color or Size variant found on product page.');
  }

  async verifyStaticProductHeadings() {
    await this.page.evaluate(() => window.scrollBy(0, 600));
    await this.obj.customerReviewsHeading.scrollIntoViewIfNeeded().catch(() => {});
    await this.obj.customerReviewsHeading
      .waitFor({ state: 'visible', timeout: 4000 })
      .catch(() => {});

    const aboutVisible = await this.obj.aboutThisItemHeading.isVisible().catch(() => false);
    const reviewsVisible = await this.obj.customerReviewsHeading.isVisible().catch(() => false);

    const bodyText = await this.page.locator('body').innerText();
    const hasAboutOrDetails =
      aboutVisible ||
      /About this item|Technical Details|Product information/i.test(bodyText);
    const hasReviews = reviewsVisible || /Customer reviews/i.test(bodyText);

    assert.equal(
      hasAboutOrDetails,
      true,
      'Expected "About this item" heading on the product page.'
    );
    assert.equal(
      hasReviews,
      true,
      'Expected "Customer reviews" heading on the product page.'
    );
  }

  async openDeliverToModal() {
    await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
    if (await this.obj.pincodeInput.isVisible().catch(() => false)) {
      return;
    }

    const triggers = [
      this.page.locator('#nav-global-location-popover-link').first(),
      this.page.locator('#contextualIngressPtLink').first()
    ];

    for (let attempt = 0; attempt < triggers.length; attempt += 1) {
      const trigger = triggers[attempt];
      const triggerVisible = await trigger
        .waitFor({ state: 'visible', timeout: 5000 })
        .then(() => true)
        .catch(() => false);
      if (triggerVisible) {
        await trigger.click({ timeout: 6000 }).catch(() => {});
      }

      await Promise.race([
        this.obj.pincodeInput.waitFor({ state: 'visible', timeout: 4500 }).catch(() => {}),
        this.obj.changePostalCodeLink.waitFor({ state: 'visible', timeout: 4500 }).catch(() => {})
      ]);

      if (await this.obj.changePostalCodeLink.isVisible().catch(() => false)) {
        await this.obj.changePostalCodeLink.click({ timeout: 4000 }).catch(() => {});
      }

      const inputAppeared = await this.obj.pincodeInput
        .waitFor({ state: 'visible', timeout: 4500 })
        .then(() => true)
        .catch(() => false);
      if (inputAppeared) {
        return;
      }

      // Amazon occasionally returns "Sorry, content is not available." in the location modal after AJAX variant switch.
      await this.closeDeliverToModalIfOpen();
      if (attempt < triggers.length - 1) {
        await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
        await this.obj.productTitle.waitFor({ state: 'visible', timeout: 12000 }).catch(() => {});
        await this.page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
      }
    }

    await this.obj.pincodeInput.waitFor({ state: 'visible', timeout: 15000 });
  }

  async closeDeliverToModalIfOpen() {
    if (await this.obj.popoverCloseButton.isVisible().catch(() => false)) {
      await this.obj.popoverCloseButton.click({ timeout: 3000 }).catch(() => {});
    } else if (await this.obj.pincodeInput.isVisible().catch(() => false)) {
      await this.page.keyboard.press('Escape').catch(() => {});
    }
    await this.obj.pincodeInput.waitFor({ state: 'hidden', timeout: 1200 }).catch(() => {});
    // Avoid leaving cursor over #landingImage where Amazon opens the hover zoom overlay.
    await this.page.mouse.move(0, 0).catch(() => {});
  }

  async applyDeliveryPincodeOnce(pinStr) {
    await this.openDeliverToModal();

    const headerBefore = await this.obj.deliveryLocationLine
      .innerText()
      .then((t) => t.trim())
      .catch(() => '');
    const hadPinBefore = headerBefore.includes(pinStr);

    await this.obj.pincodeInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.obj.pincodeInput.click().catch(() => {});
    await this.obj.pincodeInput.fill('');
    await this.obj.pincodeInput.pressSequentially(pinStr, { delay: 30 }).catch(async () => {
      await this.obj.pincodeInput.fill(pinStr);
    });
    await this.page.waitForTimeout(250);
    await this.obj.pincodeApplyButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.obj.pincodeApplyButton.click({ noWaitAfter: true }).catch(async () => {
      await this.obj.pincodeApplyButton.evaluate((el) => el.click()).catch(() => {});
    });

    // Amazon either updates #glow-ingress-line2 via AJAX, shows a Continue/Done button, or reloads the page.
    const deadline = Date.now() + 15000;
    const minModalSettleAt = Date.now() + 1000;
    const fallbackSubmitAt = Date.now() + 3000;
    let fallbackTriggered = false;
    let errorText = '';

    while (Date.now() < deadline) {
      try {
        if (!fallbackTriggered && Date.now() >= fallbackSubmitAt && (await this.obj.pincodeInput.isVisible().catch(() => false))) {
          fallbackTriggered = true;
          await this.obj.pincodeInput.press('Enter', { noWaitAfter: true }).catch(() => {});
          await this.page
            .locator('#GLUXZipUpdate input[type="submit"], #GLUXZipUpdate-announce')
            .first()
            .evaluate((el) => el.click())
            .catch(() => {});
        }
        if (await this.obj.pincodeConfirmContinueButton.isVisible().catch(() => false)) {
          await this.obj.pincodeConfirmContinueButton.click({ noWaitAfter: true }).catch(() => {});
          await this.page.waitForLoadState('domcontentloaded', { timeout: 6000 }).catch(() => {});
          break;
        }

        if (await this.obj.pincodeErrorLabel.isVisible().catch(() => false)) {
          const text = (await this.obj.pincodeErrorLabel.innerText().catch(() => '')).trim();
          if (text) {
            errorText = text;
            break;
          }
        }

        const headerNow = await this.obj.deliveryLocationLine
          .innerText()
          .then((t) => t.trim())
          .catch(() => '');
        const modalStillOpen = await this.obj.pincodeInput.isVisible().catch(() => false);

        if (headerNow.includes(pinStr) && (!hadPinBefore || !modalStillOpen || Date.now() >= minModalSettleAt)) {
          break;
        }
      } catch {
        // Ignore transient navigation / execution-context-destroyed errors while Amazon reloads the page.
        await this.page.waitForLoadState('domcontentloaded', { timeout: 6000 }).catch(() => {});
      }

      await this.page.waitForTimeout(200).catch(() => {});
    }

    await this.closeDeliverToModalIfOpen();

    if (errorText) {
      assert.equal(errorText, '', `Unexpected error for valid pincode ${pinStr}: ${errorText}`);
    }

    await this.obj.deliveryLocationLine.waitFor({ state: 'visible', timeout: 15000 });
    const locationText = (await this.obj.deliveryLocationLine.innerText()).trim();
    return locationText;
  }

  async checkValidDeliveryPincode(pincode) {
    const pinStr = String(pincode);
    const currentHeader = await this.obj.deliveryLocationLine
      .innerText({ timeout: 3000 })
      .then((t) => t.trim())
      .catch(() => '');

    let locationText = currentHeader;
    if (!this.appliedPincodes.has(pinStr) || !currentHeader.includes(pinStr)) {
      locationText = await this.applyDeliveryPincodeOnce(pinStr);

      if (!locationText.includes(pinStr)) {
        await this.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
        await this.obj.productTitle.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        locationText = await this.applyDeliveryPincodeOnce(pinStr);
      }
      this.appliedPincodes.add(pinStr);
    }

    assert.ok(
      locationText.includes(pinStr),
      `Expected delivery location header to include "${pinStr}", got "${locationText}".`
    );

    const blockVisible = await this.obj.deliveryBlockMessage
      .waitFor({ state: 'visible', timeout: 20000 })
      .then(() => true)
      .catch(() => false);
    if (!blockVisible) {
      await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
      await this.obj.deliveryBlockMessage.waitFor({ state: 'visible', timeout: 20000 });
    }
    const deliveryBlockText = (
      await this.obj.deliveryBlockMessage.innerText().catch(() => '')
    ).trim();
    assert.ok(
      deliveryBlockText.length > 0,
      `Expected delivery date/message for pincode ${pinStr}.`
    );

    return { pincode: pinStr, locationText, deliveryBlockText };
  }

  async readVisiblePincodeError() {
    if (await this.obj.pincodeErrorLabel.isVisible().catch(() => false)) {
      const text = (await this.obj.pincodeErrorLabel.innerText({ timeout: 2000 }).catch(() => '')).trim();
      if (text) return text;
    }
    const domError = await this.page
      .evaluate(() => {
        const inputEl = document.querySelector('#GLUXZipUpdateInput');
        const modalOpen = inputEl && inputEl.getBoundingClientRect().height > 0;
        if (!modalOpen) return '';

        const isElementShown = (el) => {
          if (!el) return false;
          const st = window.getComputedStyle(el);
          if (st.display !== 'none' && st.visibility !== 'hidden' && st.opacity !== '0') {
            const boxTarget = el.querySelector('.a-alert-inline-error, .a-alert-container, div') || el;
            const rect = boxTarget.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) return true;
          }
          // Amazon's GLUXPostalUpdateAction sets style="display: inline;" on #GLUXZipError on invalid pincode
          // even when .GLUX_Hidden CSS rule stays attached on the span.
          const inlineDisp = (el.style && el.style.display || '').toLowerCase();
          return inlineDisp === 'inline' || inlineDisp === 'block';
        };

        const selectors = [
          '#GLUXZipError',
          '#GLUXZipInvalidError',
          '#GLUXZipServerError',
          '#GLUXZipInputSection .a-alert-inline-error',
          '.a-popover-content .a-alert-error',
          '.a-popover-content [role="alert"]'
        ];
        for (const sel of selectors) {
          for (const el of document.querySelectorAll(sel)) {
            if (isElementShown(el)) {
              const txt = (el.textContent || el.innerText || '').replace(/\s+/g, ' ').trim();
              if (txt) return txt;
            }
          }
        }
        for (const popover of document.querySelectorAll('.a-popover-content')) {
          const rect = popover.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            const txt = popover.innerText || '';
            const m = txt.match(/Please enter a valid pincode|Enter a valid pincode|valid pincode/i);
            if (m) return m[0];
          }
        }
        return '';
      })
      .catch(() => '');
    return String(domError || '').trim();
  }

  async checkInvalidDeliveryPincode(invalidPincode) {
    let errorText = '';
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await this.openDeliverToModal();
      await this.obj.pincodeInput.waitFor({ state: 'visible', timeout: 10000 });
      // Give Amazon's GLOW popover script a moment to bind GLUXPostalUpdateAction before submitting.
      await this.page.waitForTimeout(800);
      await this.obj.pincodeInput.click({ timeout: 4000 }).catch(() => {});
      await this.obj.pincodeInput.fill('', { timeout: 4000 }).catch(() => {});
      await this.obj.pincodeInput.pressSequentially(String(invalidPincode), { delay: 30 }).catch(async () => {
        await this.safeFill(this.obj.pincodeInput, String(invalidPincode), 5000);
      });
      const currentVal = await this.obj.pincodeInput.inputValue({ timeout: 2000 }).catch(() => '');
      if (currentVal !== String(invalidPincode)) {
        await this.safeFill(this.obj.pincodeInput, String(invalidPincode), 5000);
      }
      await this.page.waitForTimeout(300);

      const applyWrapper = this.page.locator('#GLUXZipUpdate').first();
      if (await applyWrapper.isVisible().catch(() => false)) {
        await applyWrapper.click({ timeout: 5000, noWaitAfter: true }).catch(async () => {
          await this.obj.pincodeApplyButton.click({ force: true, timeout: 3000, noWaitAfter: true }).catch(() => {});
        });
      } else {
        await this.obj.pincodeApplyButton.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
        await this.obj.pincodeApplyButton.click({ timeout: 5000, noWaitAfter: true }).catch(async () => {
          await this.obj.pincodeApplyButton.click({ force: true, timeout: 3000, noWaitAfter: true }).catch(() => {});
        });
      }

      const waitForError = async (maxMs) => {
        const end = Date.now() + maxMs;
        while (Date.now() < end) {
          const found = await this.readVisiblePincodeError();
          if (found) return found;
          await this.page.waitForTimeout(250).catch(() => {});
        }
        return '';
      };

      errorText = await waitForError(4000);
      if (errorText) break;

      await this.obj.pincodeApplyButton.click({ force: true, timeout: 3000, noWaitAfter: true }).catch(() => {});
      await this.obj.pincodeInput.press('Enter', { timeout: 3000, noWaitAfter: true }).catch(() => {});
      await this.page
        .evaluate(() => {
          const btn = document.querySelector('#GLUXZipUpdate input[type="submit"], #GLUXZipUpdate-announce');
          if (btn) btn.click();
        })
        .catch(() => {});

      errorText = await waitForError(4500);
      if (errorText) break;

      await this.closeDeliverToModalIfOpen();
      if (attempt === 0) {
        await this.page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
        await this.obj.productTitle.waitFor({ state: 'visible', timeout: 12000 }).catch(() => {});
      }
    }

    // Keep the location modal open when the red validation error is shown so TC05 screenshot captures it clearly.
    if (!errorText) {
      await this.closeDeliverToModalIfOpen();
    }
    assert.ok(errorText, `Expected invalid pincode error message for "${invalidPincode}", but none appeared.`);
    assert.match(
      errorText,
      /enter a valid pincode|valid pincode|invalid pincode/i,
      `Expected "Enter a valid pincode" error message, got "${errorText}".`
    );
    return errorText;
  }
}

module.exports = ProductDetailsAction;
