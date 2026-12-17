const { setWorldConstructor, World } = require('@cucumber/cucumber');

class CustomWorld extends World {
  constructor(options) {
    super(options);
    this.browser = null;
    this.context = null;
    this.page = null;
    this.flightsActions = null;
    this.amazonPayActions = null;
    this.amazonProductActions = null;
    this.amazonHealthActions = null;
    this.amazonPriceActions = null;
    this.amazonBooksActions = null;
    this.scenarioVideo = null;
  }
}

setWorldConstructor(CustomWorld);