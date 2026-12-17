const { expect } = require('@playwright/test');
const BasePage = require('../baseclass/BasePage');
const { AmazonWishlistPage } = require('../pageobject/AmazonWishlistPage');

class AmazonWishlistActions extends BasePage {
  constructor(
    page,
    listName = process.env.AMAZON_TEST_LIST_NAME || 'Automation Test List'
  ) {
    super(page);
    this.listName = listName;
    this.wishlistPage = new AmazonWishlistPage(page);
    this.currentProduct = null;
  }

  async assertAuthenticated() {
    if (/\/ap\/(?:signin|cvf|captcha)/i.test(this.page.url())) {
      throw new Error(
        'Amazon wishlist tests require a valid Vrushali/auth.json session. Refresh it locally with "npm run auth"; do not enter credentials in the test.'
      );
    }

    const accountLabel = this.page.locator(
      'xpath=//*[@id="nav-link-accountList-nav-line-1"]'
    );
    await accountLabel.waitFor({ state: 'visible', timeout: 10000 });
    const accountText = (await accountLabel.innerText()).trim();
    if (!accountText || /sign\s*in/i.test(accountText)) {
      throw new Error(
        'Amazon wishlist tests require an already signed-in session in Vrushali/auth.json.'
      );
    }
  }

  async findVisibleLocator(locator) {
    const count = await locator.count();
    for (let index = 0; index < count; index += 1) {
      const candidate = locator.nth(index);
      if (await candidate.isVisible()) {
        return candidate;
      }
    }
    return null;
  }

  async openHomePage() {
    await this.openUrl(this.wishlistPage.homeUrl);
    await this.assertAuthenticated();
    await this.wishlistPage.searchBox.waitFor({ state: 'visible', timeout: 20000 });
  }

  async searchProduct(searchTerm) {
    await this.fillInput(this.wishlistPage.searchBox, searchTerm);
    await this.clickElement(this.wishlistPage.searchButton);
    await this.wishlistPage.searchResults.first().waitFor({
      state: 'visible',
      timeout: 30000,
    });
    await this.assertAuthenticated();
  }

  async getProductInfoFromResult(result) {
    const resultAsin = (await result.getAttribute('data-asin'))?.trim();
    if (resultAsin && /^[A-Z0-9]{10}$/i.test(resultAsin)) {
      return { asin: resultAsin };
    }

    const productLink = result.locator(
      'a[href*="/dp/"], a[href*="/gp/product/"]'
    ).first();
    if (!(await productLink.count())) {
      return null;
    }
    const href = decodeURIComponent((await productLink.getAttribute('href')) || '');
    const asin = href.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
    return asin ? { asin } : null;
  }

  async findAddToListControl() {
    return (
      (await this.findVisibleLocator(this.wishlistPage.addToListDropdown)) ||
      (await this.findVisibleLocator(this.wishlistPage.addToListButtons))
    );
  }

  async openProductFromSearch(searchTerm, excludedAsins = []) {
    await this.searchProduct(searchTerm);
    const results = this.wishlistPage.searchResults;
    const candidateAsins = [];
    const resultCount = await results.count();

    for (let index = 0; index < resultCount; index += 1) {
      const result = results.nth(index);
      const info = await this.getProductInfoFromResult(result);
      if (!info || excludedAsins.includes(info.asin)) {
        continue;
      }
      candidateAsins.push(info.asin);
    }

    for (const asin of candidateAsins) {
      const product = await this.openProductByAsin(asin);
      if (await this.findAddToListControl()) {
        return product;
      }
    }

    throw new Error(
      `No result for "${searchTerm}" showed an Add to Wish List or Add to List control.`
    );
  }

  async openProductByAsin(asin) {
    await this.openUrl(`${this.wishlistPage.homeUrl}dp/${asin}`, {
      waitUntil: 'commit',
      timeout: 45000,
    });
    await this.assertAuthenticated();
    await this.wishlistPage.productTitle.waitFor({ state: 'visible', timeout: 30000 });

    const pageAsin = this.page.url().match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1];
    if (pageAsin && pageAsin !== asin) {
      throw new Error(`Amazon opened ${pageAsin} instead of the selected product ${asin}.`);
    }

    this.currentProduct = {
      asin: pageAsin || asin,
      title: (await this.wishlistPage.productTitle.innerText()).trim(),
    };
    return this.currentProduct;
  }

  async openTestList() {
    await this.openUrl(`${this.wishlistPage.homeUrl}gp/registry/wishlist/`);
    await this.assertAuthenticated();

    let testListLink = this.wishlistPage.getTestListLink(this.listName).first();
    if (!(await testListLink.isVisible())) {
      await this.createTestList();
      await this.assertAuthenticated();
      return;
    }
    await testListLink.waitFor({ state: 'visible', timeout: 15000 });
    await this.clickElement(testListLink);
    await this.assertAuthenticated();
    await this.wishlistPage.wishlistItemsContainer.waitFor({
      state: 'attached',
      timeout: 20000,
    });
  }

  async createTestList() {
    const createListControl = await this.findVisibleLocator(
      this.wishlistPage.createListControls
    );
    if (!createListControl) {
      throw new Error('Amazon did not show the Create a List control.');
    }
    await this.clickElement(createListControl);

    await this.wishlistPage.listNameInputs.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    await this.fillInput(this.wishlistPage.listNameInputs, this.listName);

    const createListButton = await this.findVisibleLocator(
      this.wishlistPage.createListButtons
    );
    if (!createListButton) {
      throw new Error('Amazon did not show the Create List button.');
    }
    await this.clickElement(createListButton);
    await this.wishlistPage.wishlistItemsContainer.waitFor({
      state: 'attached',
      timeout: 30000,
    });
  }

  async tryCreateWishlistWithoutName() {
    await this.openUrl(`${this.wishlistPage.homeUrl}gp/registry/wishlist/`);
    await this.assertAuthenticated();

    const createListControl = await this.findVisibleLocator(
      this.wishlistPage.createListControls
    );
    if (!createListControl) {
      throw new Error('Amazon did not show the Create a List control.');
    }
    await this.clickElement(createListControl);

    await this.wishlistPage.listNameInputs.waitFor({
      state: 'visible',
      timeout: 15000,
    });
    const listNameInput = await this.findVisibleLocator(
      this.wishlistPage.listNameInputs
    );
    if (!listNameInput) {
      throw new Error('Amazon did not show the list name input.');
    }
    await this.fillInput(listNameInput, '');

    const createListButton = await this.findVisibleLocator(
      this.wishlistPage.createListButtons
    );
    if (!createListButton) {
      throw new Error('Amazon did not show the Create List button.');
    }
    await this.clickElement(createListButton);

    const validationMessage = await this.findVisibleLocator(
      this.wishlistPage.listNameValidationMessages
    );
    const nativeValidation = await listNameInput.evaluate((input) => ({
      valueMissing: input.validity.valueMissing,
      message: input.validationMessage,
    }));
    if (!validationMessage && !nativeValidation.valueMissing) {
      throw new Error(
        'Amazon did not show a validation message after submitting an empty list name.'
      );
    }

    return {
      validationMessage: validationMessage
        ? (await validationMessage.innerText()).trim()
        : 'List name is required.',
      dialogStillVisible: await listNameInput.isVisible(),
    };
  }

  async getWishlistItemAsins() {
    await this.openTestList();
    return this.readWishlistItemAsins();
  }

  async readWishlistItemAsins() {
    await this.wishlistPage.wishlistItemsContainer.waitFor({
      state: 'attached',
      timeout: 20000,
    });
    return this.wishlistPage.wishlistItems.evaluateAll((rows) =>
      rows
        .filter((row) => {
          const style = getComputedStyle(row);
          return (
            row.getClientRects().length > 0 &&
            style.visibility !== 'hidden' &&
            !row.classList.contains('g-item-sortable-removed')
          );
        })
        .map((row) => {
          const link = row.querySelector(
            'a[href*="/dp/"], a[href*="/gp/product/"]'
          );
          return link?.href.match(
            /\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i
          )?.[1];
        })
        .filter(Boolean)
    );
  }

  async getWishlistItemAsin(item) {
    const productLinks = item.locator(
      'xpath=.//a[contains(@href,"/dp/") or contains(@href,"/gp/product/")]'
    );
    const href = await productLinks.first().getAttribute('href');
    return href?.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i)?.[1] || null;
  }

  async selectTestListIfPrompted() {
    const listOptions = this.wishlistPage.getTestListOption(this.listName);
    const confirmations = this.wishlistPage.addToListConfirmation;

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const listOption = await this.findVisibleLocator(listOptions);
      if (listOption) {
        await this.clickElement(listOption);
        return;
      }
      if (await this.findVisibleLocator(confirmations)) {
        return;
      }
      await this.waitShort(250);
    }

    throw new Error(
      `Amazon did not show a list choice or add confirmation for "${this.listName}".`
    );
  }

  async addCurrentProductToTestList() {
    if (!this.currentProduct) {
      throw new Error('Open a product details page before adding it to a wishlist.');
    }

    await this.assertAuthenticated();
    const addButton = await this.findAddToListControl();
    if (!addButton) {
      throw new Error('Amazon did not show an Add to Wish List or Add to List control.');
    }
    await this.clickElement(addButton, 20000);
    await this.selectTestListIfPrompted();
  }

  async ensureProductSaved(productData, expectedAsin, excludedAsins = []) {
    const existingAsins = await this.getWishlistItemAsins();
    await this.openHomePage();
    const product = expectedAsin
      ? await this.openProductByAsin(expectedAsin)
      : await this.openProductFromSearch(productData.searchTerm, excludedAsins);

    if (!existingAsins.includes(product.asin)) {
      await this.addCurrentProductToTestList();
    }

    const savedAsins = await this.getWishlistItemAsins();
    expect(
      savedAsins.filter((asin) => asin === product.asin),
      `Product "${product.title}" should appear once in "${this.listName}".`
    ).toHaveLength(1);
    return product;
  }

  async removeWishlistProduct(asin) {
    await this.openTestList();
    const rows = this.wishlistPage.wishlistItems;
    let matchingRow = null;

    for (let index = 0; index < await rows.count(); index += 1) {
      const row = rows.nth(index);
      const rowAsin = await this.getWishlistItemAsin(row);
      if (rowAsin === asin) {
        matchingRow = row;
        break;
      }
    }

    if (!matchingRow) {
      throw new Error(`Wishlist item ${asin} was not found in "${this.listName}".`);
    }

    const removeButton = await this.findVisibleLocator(
      this.wishlistPage.getRemoveButton(matchingRow)
    );
    if (!removeButton) {
      throw new Error(`Amazon did not show a remove control for wishlist item ${asin}.`);
    }
    await this.clickElement(removeButton);
    const deleteConfirmation = await this.findVisibleLocator(
      this.wishlistPage.deleteConfirmation
    );
    if (deleteConfirmation) {
      await this.clickElement(deleteConfirmation);
    }
    await expect(matchingRow).toHaveClass(/g-item-sortable-removed/, {
      timeout: 20000,
    });
  }
}

module.exports = { AmazonWishlistActions };
