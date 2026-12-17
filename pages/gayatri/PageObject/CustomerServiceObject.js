const BasePage = require('../BaseClass/BasePage');

class CustomerServiceObject extends BasePage {
  constructor(page, context) {
    super(page, context);
  }

  get customerServiceNavLink() {
    return this.page.locator('#nav-xshop a:has-text("Customer Service")').first();
  }

  get helpSearchInput() {
    return this.page
      .locator('input#hubHelpSearchInput, input[placeholder*="help content" i]:visible, input[placeholder*="help" i]:visible')
      .first();
  }

  helpTabByName(tabLabel) {
    const idMap = {
      orders: '#tab-Orders, [role="tab"]:has-text("Orders")',
      subscriptions: '#tab-Subscriptions, [role="tab"]:has-text("Subscriptions")',
      'amazon devices': '#tab-Amazon-devices, [role="tab"]:has-text("Amazon devices")',
      'digital content': '#tab-Digital-content, #tab-Digital-orders, [role="tab"]:has-text("Digital content"), [role="tab"]:has-text("Digital orders")',
      'digital orders': '#tab-Digital-orders, #tab-Digital-content, [role="tab"]:has-text("Digital orders"), [role="tab"]:has-text("Digital content")'
    };
    const key = String(tabLabel || '').trim().toLowerCase();
    if (idMap[key]) {
      return this.page.locator(idMap[key]).first();
    }
    return this.page.locator(`[id^="tab-"]:has-text("${tabLabel}"), [role="tab"]:has-text("${tabLabel}")`).first();
  }
}

module.exports = CustomerServiceObject;
