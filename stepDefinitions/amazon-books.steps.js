const { Given, When, Then } = require('@cucumber/cucumber');

Given(
  'the user is on Amazon homepage for books',
  async function () {
    await this.amazonBooksActions.verifyAmazonHomepage();
  }
);

When(
  'the user clicks Kindle eBooks in the navigation',
  async function () {
    await this.amazonBooksActions.openKindleEbooks();
  }
);

When(
  'the user clicks Bestsellers in the navigation',
  async function () {
    await this.amazonBooksActions.openBestsellers();
  }
);

When(
  'the user selects the Books category',
  async function () {
    await this.amazonBooksActions.selectBooksCategory();
  }
);

When(
  'the user clicks New Releases in the navigation',
  async function () {
    await this.amazonBooksActions.openNewReleases();
  }
);

When(
  'the user clicks Books in the top navigation',
  async function () {
    await this.amazonBooksActions.openBooksCategory();
  }
);

When(
  'the user searches for book {string}',
  async function (searchTerm) {
    await this.amazonBooksActions.searchForBook(searchTerm);
  }
);

When(
  'the user applies the English language filter',
  async function () {
    await this.amazonBooksActions.applyEnglishLanguageFilter();
  }
);

When(
  'the user sorts results by Price Low to High',
  async function () {
    await this.amazonBooksActions.sortPriceLowToHigh();
  }
);

When(
  'the user opens the first book result',
  async function () {
    await this.amazonBooksActions.openFirstBookDetail();
  }
);

When('the user adds the book to cart', async function () {
  await this.amazonBooksActions.addBookToCart();
});

When(
  'the user applies the Kindle Unlimited filter',
  async function () {
    await this.amazonBooksActions.applyKindleUnlimitedFilter();
  }
);

When(
  'the user opens an unavailable book',
  async function () {
    await this.amazonBooksActions.openUnavailableBook();
  }
);

Then(
  'the Kindle eBooks page should display ebooks',
  async function () {
    await this.amazonBooksActions.verifyKindleEbooks();
  }
);

Then(
  'the Books bestseller list should display product information',
  async function () {
    await this.amazonBooksActions.verifyBestsellers();
  }
);

Then(
  'the New Releases page should display product information',
  async function () {
    await this.amazonBooksActions.verifyNewReleases();
  }
);

Then('the Books category page should open', async function () {
  await this.amazonBooksActions.verifyBooksCategory();
});

Then(
  'search results for {string} should be displayed',
  async function (searchTerm) {
    await this.amazonBooksActions.verifySearchResults(searchTerm);
  }
);

Then(
  'search results for author {string} should be displayed',
  async function (authorName) {
    await this.amazonBooksActions.verifyAuthorSearch(authorName);
  }
);

Then(
  'English language results should be displayed',
  async function () {
    await this.amazonBooksActions.verifyEnglishLanguageFilter();
  }
);

Then(
  'the first book should have the lowest visible price',
  async function () {
    await this.amazonBooksActions.verifyPriceSort();
  }
);

Then(
  'the book detail page should display title author price format rating and Add to Cart',
  async function () {
    await this.amazonBooksActions.verifyBookDetail();
  }
);

Then(
  'the cart count should increase and confirmation should be displayed',
  async function () {
    await this.amazonBooksActions.verifyCartAdded();
  }
);

Then(
  'every visible book should show the Kindle Unlimited tag',
  async function () {
    await this.amazonBooksActions.verifyKindleUnlimitedFilter();
  }
);

Then(
  'the no-results message should be displayed',
  async function () {
    await this.amazonBooksActions.verifyNoResults();
  }
);

Then(
  'the unavailable message should be displayed and Add to Cart should not be available',
  async function () {
    await this.amazonBooksActions.verifyUnavailableBook();
  }
);
