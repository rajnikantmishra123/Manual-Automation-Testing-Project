const {
  AmazonSearchFiltersActions,
} = require('../pageaction/AmazonSearchFiltersActions');

class AmazonSearchFiltersPage {
  constructor(page) {
    this.actions = new AmazonSearchFiltersActions(page);
  }
}

module.exports = { AmazonSearchFiltersPage };
