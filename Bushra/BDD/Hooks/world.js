const { setWorldConstructor } = require('@cucumber/cucumber');

/**
 * CustomWorld: Holds shared browser, page, actions, and test values between steps.
 */
class CustomWorld {
  constructor({ parameters }) {
    this.parameters = parameters || {};
    this.browser = null;
    this.context = null;
    this.page = null;
    this.cartActions = null;
    this.previousCount = 0;
    this.previousSubtotal = 0;
    this.scenarioName = '';
    this.scenarioNote = '';
  }
}

setWorldConstructor(CustomWorld);
