const {
  AmazonWishlistActions,
} = require('../../tests/pageaction/AmazonWishlistActions');

class AmazonWishlistPage {
  constructor(page) {
    this.actions = new AmazonWishlistActions(page);
  }
}

module.exports = { AmazonWishlistPage };
