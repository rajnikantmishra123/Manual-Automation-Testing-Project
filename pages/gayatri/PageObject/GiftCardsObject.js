const BasePage = require('../BaseClass/BasePage');

class GiftCardsObject extends BasePage {
  constructor(page, context) {
    super(page, context);
  }

  get giftCardsNavLink() {
    return this.page.locator('#nav-xshop a:has-text("Gift Cards")').first();
  }

  get firstGiftCardProductLink() {
    return this.page.locator('a[href*="/dp/"]:visible').first();
  }

  get gcOrderForm() {
    return this.page.locator('#gc-order-form').first();
  }

  get designThumbOne() {
    return this.page.locator('#gc-mini-design-thumb-1').first();
  }

  get designThumbTwo() {
    return this.page.locator('#gc-mini-design-thumb-2').first();
  }

  get hiddenAsinInput() {
    return this.page.locator('#gc-order-form-asin').first();
  }

  get hiddenAmountInput() {
    return this.page.locator('#gc-order-form-amount').first();
  }

  get emailDeliveryButton() {
    return this.page.locator('#gc-delivery-mechanism-button-Email-announce').first();
  }

  get shareableDeliveryButton() {
    return this.page.locator('#gc-delivery-mechanism-button-Shareable-announce').first();
  }

  get addToCartButton() {
    return this.page.locator('#gc-order-form-atc, input[name="submit.gc-add-to-cart"]').first();
  }

  get validationErrorLabels() {
    return this.page.locator('.a-alert-inline-error:visible, .a-alert-error:visible, [id*="error" i]:visible');
  }

  amountPickerButton(pickerIndex) {
    return this.page.locator(`#gc-mini-picker-amount-${pickerIndex}`).first();
  }
}

module.exports = GiftCardsObject;
