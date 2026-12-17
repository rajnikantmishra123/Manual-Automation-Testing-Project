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

class AmazonWishlistPage {
  constructor(page) {
    this.page = page;

    this.homeUrl = 'https://www.amazon.in/';
    this.searchBox = page.locator('xpath=//*[@id="twotabsearchtextbox"]');
    this.searchButton = page.locator('xpath=//*[@id="nav-search-submit-button"]');
    this.searchResults = page.locator(
      '#search div[data-component-type="s-search-result"]'
    );
    this.productTitle = page.locator('xpath=//span[@id="productTitle"]');
    this.wishlistItemsContainer = page.locator('xpath=//*[@id="g-items"]');
    this.wishlistItems = page.locator(
      'xpath=//*[@id="g-items"]//li[starts-with(@id,"item_") or @data-itemid]'
    );
    this.addToListButtons = page.locator(
      'xpath=//*[@id="add-to-wishlist-button-submit" or @id="add-to-wishlist-button" or @id="wishListMainButton" or @name="submit.add-to-wishlist"] | //button[contains(normalize-space(.),"Add to Wish List") or contains(normalize-space(.),"Add to List")] | //input[contains(@value,"Add to Wish List") or contains(@value,"Add to List")]'
    );
    this.addToListDropdown = page.locator(
      'xpath=//*[@id="add-to-wishlist-button"]'
    );
    this.addToListConfirmation = page.locator(
      'xpath=//*[@id="wl-huc-postanimation" or @id="wl-huc-postanimation-text"]'
    );
    this.deleteConfirmation = page.locator(
      'xpath=//button[normalize-space(.)="Yes"] | //input[@value="Yes"]'
    );
    this.createListControls = page.locator(
      'xpath=//button[normalize-space(.)="Create a List"] | //a[normalize-space(.)="Create a List"] | //input[@value="Create a List"]'
    );
    this.createListDialog = page.getByRole('dialog', {
      name: /Create a new list/i,
    });
    this.listNameInputs = this.createListDialog.getByRole('textbox', {
      name: /List name/i,
    });
    this.createListButtons = this.createListDialog.getByRole('button', {
      name: 'Create List',
    });
    this.listNameValidationMessages = page.locator(
      'xpath=//*[@id="list-name-error" or @id="list-name-error-msg" or contains(@id,"list-name-error") or @role="alert"] | //*[@role="alert"]//*[contains(normalize-space(.),"name") or contains(normalize-space(.),"required")]'
    );
  }

  getTestListLink(listName) {
    const listNameLiteral = xpathLiteral(listName);
    return this.page.locator(
      `xpath=//a[contains(@href,"/hz/wishlist/ls/") and (normalize-space(.)=${listNameLiteral} or .//*[normalize-space(.)=${listNameLiteral}])]`
    );
  }

  getTestListOption(listName) {
    const listNameLiteral = xpathLiteral(listName);
    return this.page.locator(
      `xpath=//*[normalize-space(.)=${listNameLiteral} or @value=${listNameLiteral}]`
    );
  }

  getRemoveButton(item) {
    return item.locator(
      'xpath=.//input[@name="submit.deleteItem"] | .//button[contains(@aria-label,"Delete") or normalize-space(.)="Delete"] | .//a[normalize-space(.)="Delete"]'
    );
  }
}

module.exports = { AmazonWishlistPage };
