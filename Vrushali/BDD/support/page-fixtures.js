const { Before, setDefaultTimeout } = require('@cucumber/cucumber');
const {
  AmazonCustomerReviewsPage,
} = require('../pages/AmazonCustomerReviewsPage');
const {
  AmazonSearchFiltersPage,
} = require('../pages/AmazonSearchFiltersPage');
const { AmazonWishlistPage } = require('../pages/AmazonWishlistPage');

Before({ tags: '@customer-reviews' }, function () {
  this.customerReviewsPage = new AmazonCustomerReviewsPage(this.page);
});

Before({ tags: '@search-filters' }, function () {
  this.searchFiltersPage = new AmazonSearchFiltersPage(this.page);
});

Before({ tags: '@wishlist' }, function () {
  setDefaultTimeout(8 * 60 * 1000);
  this.wishlistPage = new AmazonWishlistPage(this.page);
});
