const {
  AmazonCustomerReviewsActions,
} = require('../pageaction/AmazonCustomerReviewsActions');

class AmazonCustomerReviewsPage {
  constructor(page) {
    this.actions = new AmazonCustomerReviewsActions(page);
  }
}

module.exports = { AmazonCustomerReviewsPage };
