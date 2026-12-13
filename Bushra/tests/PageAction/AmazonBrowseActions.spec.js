const BasePage = require('../BaseClass/BasePage.spec');
const AmazonBrowsePage = require('../PageObject/AmazonBrowsePage.spec');
const { parsePrice } = require('../../util/helpers');

const CATEGORY = {
  handloom: {
    title: 'Handloom & Handicrafts',
    query: 'handloom handicrafts',
    url: '/gp/browse.html?node=16676064031&ref_=nav_em_nav_amazon_karigar_0_1_1_27',
  },
  clearance: {
    title: 'Clearance Store',
    query: 'clearance store',
    url: '/b?node=14284467031&ref_=nav_em_sbc_desktop_outlet_0_1_1_32',
  },
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

class AmazonBrowseActions extends BasePage {
  constructor(page) {
    super(page);
    this.browsePage = new AmazonBrowsePage(page);
    this.lastQuery = '';
  }

  async openHomepage() {
    await this.openUrl('https://www.amazon.in/');
    await this.assertAmazonSearchReady();
  }

  async assertAmazonSearchReady() {
    if (await this.isVisible(this.browsePage.searchBox, 30000)) return;

    const url = this.page.url();
    const bodyText = await this.page.locator('body').innerText().catch(() => '');
    if (/captcha|robot|automated access|verify.*human|characters you see/i.test(bodyText)) {
      throw new Error('Amazon displayed a verification challenge. Complete it in the browser, then rerun the test.');
    }
    if (/\/ap\/signin/i.test(url)) {
      throw new Error('Amazon sign-in state has expired. Run npm run auth:save and rerun the test.');
    }
    throw new Error(`Amazon search header was not available at ${url}`);
  }

  async openThroughAllMenu(categoryKey) {
    const category = CATEGORY[categoryKey];
    if (!category) throw new Error(`Unknown Amazon category: ${categoryKey}`);

    await this.openHomepage();
    await this.clickElement(this.browsePage.allMenu);
    const menuOpened = await this.isVisible(this.browsePage.menuPanel, 8000);
    const categoryLink = menuOpened
      ? this.browsePage.menuPanel
        .locator('a.hmenu-item')
        .filter({ hasText: new RegExp(escapeRegex(category.title), 'i') })
        .first()
      : null;
    const linkFound = Boolean(categoryLink && await categoryLink.isVisible().catch(() => false));
    const href = linkFound ? await categoryLink.getAttribute('href') : '';
    await this.openUrl(new URL(href || category.url, 'https://www.amazon.in').toString());
    this.lastQuery = category.query;

    if (categoryKey === 'handloom') {
      const hasProductResults = await this.waitForSearchState(8000)
        .then((state) => state === 'results')
        .catch((error) => {
          if (error.message.startsWith('Amazon search results did not finish loading')) return false;
          throw error;
        });
      if (!hasProductResults) await this.search(category.query);
    }

    return { title: category.title, menuLinkFound: linkFound };
  }

  async search(query) {
    const currentUrl = this.page.url();
    const onAmazon = /^https:\/\/(?:www\.)?amazon\.in\//i.test(currentUrl);
    if (!onAmazon || /\/dp\/|\/gp\/product\//i.test(currentUrl)) {
      await this.openHomepage();
    }
    await this.assertAmazonSearchReady();
    await this.fillText(this.browsePage.searchBox, query);
    await Promise.all([
      this.page.waitForURL(/\/s\?/i, { timeout: 30000 }).catch(() => null),
      this.browsePage.searchBox.press('Enter'),
    ]);
    await this.page.waitForLoadState('domcontentloaded').catch(() => null);
    await this.assertAmazonSearchReady();
    await this.waitForSearchState();
    this.lastQuery = query;
  }

  async waitForSearchState(timeout = 20000) {
    const resultLocator = this.browsePage.searchResults.first();
    const emptyLocator = this.browsePage.noResultsMessage
      .or(this.browsePage.noResultsText)
      .first();
    if (await this.browsePage.searchResults.count()) return 'results';
    if (await emptyLocator.isVisible().catch(() => false)) return 'empty';

    const resultState = resultLocator
      .waitFor({ state: 'visible', timeout })
      .then(() => 'results')
      .catch(() => null);
    const emptyState = emptyLocator
      .waitFor({ state: 'visible', timeout })
      .then(() => 'empty')
      .catch(() => null);
    const state = await Promise.race([resultState, emptyState]);
    if (!state) {
      throw new Error('Amazon search results did not finish loading or show a no-results message.');
    }
    return state;
  }

  async getResultSummary() {
    await this.waitForSearchState();
    const count = await this.browsePage.searchResults.count();
    let firstCard = count ? this.browsePage.searchResults.first() : null;
    let firstPrice = 0;
    for (let index = 0; index < count; index++) {
      const card = this.browsePage.searchResults.nth(index);
      const offscreenPrice = card.locator('.a-price .a-offscreen').first();
      let priceText = (await offscreenPrice.count()) ? await offscreenPrice.textContent() : '';
      firstPrice = parsePrice(priceText);
      if (!firstPrice) {
        const wholePrice = card.locator('.a-price-whole').first();
        priceText = (await wholePrice.count()) ? await wholePrice.textContent() : '';
        firstPrice = parsePrice(priceText);
      }
      if (firstPrice > 0) {
        firstCard = card;
        break;
      }
    }
    const rating = firstCard
      ? firstCard.locator('[aria-label*="out of 5"], .a-icon-star-small .a-icon-alt').first()
      : null;
    const firstRating = rating && await rating.count()
      ? (await rating.getAttribute('aria-label')) || (await rating.innerText())
      : '';
    const deal = firstCard
      ? firstCard.locator('.s-coupon-unclipped, .a-badge-label, [data-cy="couponBadge"]').first()
      : null;
    const firstDeal = deal && await deal.count() ? await deal.innerText() : '';
    const bodyText = await this.page.locator('body').innerText();
    return {
      count,
      firstPrice,
      firstRating,
      firstDeal: firstDeal.trim(),
      hasNoResults: /no results|did not match any products|could not find|didn't find/i.test(bodyText),
    };
  }

  async getVisibleCategoryNames() {
    const values = await this.browsePage.categoryLinks.allInnerTexts();
    return [...new Set(values.map((value) => value.trim()).filter((value) => value.length > 1))];
  }

  async openSidebarCategory(category) {
    const link = this.browsePage.categoryLinks
      .filter({ hasText: new RegExp(`^\\s*${escapeRegex(category)}\\s*$`, 'i') })
      .first();
    if (await link.isVisible().catch(() => false)) {
      await link.click();
      await this.page.waitForLoadState('domcontentloaded').catch(() => null);
      await this.waitForSearchState();
      this.lastQuery = category;
      return true;
    }
    await this.search(`${CATEGORY.clearance.query} ${category}`);
    return false;
  }

  async applyFilter(label) {
    const filter = this.browsePage.refinements
      .locator('a, label, [role="link"]')
      .filter({ hasText: new RegExp(escapeRegex(label), 'i') })
      .first();
    if (!(await filter.isVisible().catch(() => false))) return false;

    const href = await filter.getAttribute('href');
    if (href) {
      await this.openUrl(new URL(href, this.page.url()).toString());
    } else {
      await filter.click();
      await this.page.waitForLoadState('domcontentloaded').catch(() => null);
    }
    await this.waitForSearchState();
    return true;
  }

  async clearFilters() {
    const clearLink = this.browsePage.refinements
      .locator('a, button')
      .filter({ hasText: /clear(?: all)?/i })
      .first();
    const clearedInPage = await clearLink.isVisible().catch(() => false);

    if (clearedInPage) {
      await clearLink.click();
      await this.page.waitForLoadState('domcontentloaded').catch(() => null);
      await this.waitForSearchState();
      return { clearedInPage: true };
    }

    const query = this.lastQuery || CATEGORY.handloom.query;
    await this.openUrl(`https://www.amazon.in/s?k=${encodeURIComponent(query)}`);
    await this.waitForSearchState();
    return { clearedInPage: false };
  }

  async openFirstProduct() {
    await this.waitForSearchState();
    const count = await this.browsePage.searchResults.count();
    let productUrl = '';
    for (let index = 0; index < count; index++) {
      const link = this.browsePage.productLinkAt(index);
      if (!(await link.count())) continue;
      const href = await link.getAttribute('href');
      if (!href || !/\/dp\/|\/gp\/product\//i.test(href)) continue;
      const candidate = new URL(href, this.page.url());
      if (candidate.hostname === 'www.amazon.in' || candidate.hostname === 'amazon.in') {
        productUrl = candidate.toString();
        break;
      }
    }
    if (!productUrl) throw new Error('No Amazon product-detail link was found in the search results.');
    await this.openUrl(productUrl);
    await this.browsePage.productTitle.waitFor({ state: 'visible', timeout: 20000 });
    await this.browsePage.productImage.waitFor({ state: 'visible', timeout: 20000 });

    const title = (await this.browsePage.productTitle.innerText()).trim();
    const price = this.browsePage.productPrice.first();
    const priceText = (await price.count()) ? await price.innerText() : '';
    const availability = (await this.browsePage.availability.count())
      ? await this.browsePage.availability.innerText()
      : '';
    const imageVisible = await this.browsePage.productImage.first().isVisible().catch(() => false);
    const addToCartVisible = await this.browsePage.addToCartButton.isVisible().catch(() => false);

    return {
      title,
      price: parsePrice(priceText),
      imageVisible,
      availability: availability.trim() || (addToCartVisible ? 'In stock or available to add' : ''),
    };
  }
}

module.exports = AmazonBrowseActions;
