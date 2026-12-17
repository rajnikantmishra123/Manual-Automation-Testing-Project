const BasePage = require('../BaseClass/BasePage');

class MyProfileObject extends BasePage {
  constructor(page, context) {
    super(page, context);
  }

  get yourProfileHeading() {
    return this.page.locator(':text-is("Your Profile"), h1:has-text("Your Profile")').first();
  }

  get browsingHistoryLink() {
    return this.page
      .locator('a[href*="/gp/history"]:visible, a:has-text("View or edit your browsing history"):visible')
      .first();
  }

  get browsingHistoryHeading() {
    return this.page
      .locator('h1:has-text("Your Browsing History"), h2:has-text("Your Browsing History"), :text-is("Your Browsing History")')
      .first();
  }

  get visibleAddButton() {
    return this.page.locator('button:text-is("Add"):visible').first();
  }

  sectionButton(sectionName) {
    return this.page.locator(`button:visible:has-text("${sectionName}")`).first();
  }
}

module.exports = MyProfileObject;
