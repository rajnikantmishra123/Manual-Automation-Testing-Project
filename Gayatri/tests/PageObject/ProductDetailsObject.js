const BasePage = require('../BaseClass/BasePage');

class ProductDetailsObject extends BasePage {
  constructor(page, context) {
    super(page, context);
  }

  get accountGreeting() {
    return this.page.locator('#nav-link-accountList-nav-line-1').first();
  }

  get searchInput() {
    return this.page.locator('#twotabsearchtextbox').first();
  }

  get searchSubmitButton() {
    return this.page.locator('#nav-search-submit-button').first();
  }

  get searchResultCards() {
    return this.page.locator('div[data-component-type="s-search-result"][data-asin]:visible');
  }

  get productTitle() {
    return this.page.locator('span#productTitle').first();
  }

  get withoutExchangeAccordion() {
    return this.page
      .locator(
        '#newAccordionRow_1 h5, #newAccordionRow_1 .a-accordion-row-a11y, #newAccordionRow_0 h5, #newAccordionRow_0 .a-accordion-row-a11y'
      )
      .first();
  }

  get addToCartButton() {
    return this.page
      .locator(
        '#add-to-cart-button:visible, #add-to-cart-button-ubb:visible, input[name="submit.add-to-cart"]:visible'
      )
      .first();
  }

  get mainProductImage() {
    return this.page.locator('#landingImage, #imgTagWrapperId img').first();
  }

  get colorSwatchItems() {
    return this.page.locator('#variation_color_name li, #inline-twister-row-color_name li');
  }

  get sizeSwatchItems() {
    return this.page.locator('#variation_size_name li, #inline-twister-row-size_name li');
  }

  get styleSwatchItems() {
    return this.page.locator('#variation_style_name li, #inline-twister-row-style_name li');
  }

  get selectedColorText() {
    return this.page
      .locator('#variation_color_name .selection, #inline-twister-expanded-dimension-text-color_name')
      .first();
  }

  get selectedSizeText() {
    return this.page
      .locator('#variation_size_name .selection, #inline-twister-expanded-dimension-text-size_name')
      .first();
  }

  get aboutThisItemHeading() {
    return this.page
      .locator('#feature-bullets h1, #feature-bullets h2, #feature-bullets :text-matches("About this item", "i"), :text-matches("About this item", "i")')
      .first();
  }

  get customerReviewsHeading() {
    return this.page
      .locator('#reviewsMedley :text-matches("Customer reviews", "i"), h2:has-text("Customer reviews"), :text-matches("Customer reviews", "i")')
      .first();
  }

  get deliverToTrigger() {
    return this.page
      .locator('#nav-global-location-popover-link, #contextualIngressPtLink')
      .first();
  }

  get changePostalCodeLink() {
    return this.page.locator('#GLUXChangePostalCodeLink:visible').first();
  }

  get pincodeInput() {
    return this.page.locator('#GLUXZipUpdateInput').first();
  }

  get pincodeApplyButton() {
    return this.page
      .locator('#GLUXZipUpdate input[type="submit"]:visible, #GLUXZipUpdate input[type="submit"], #GLUXZipUpdate-announce')
      .first();
  }

  get pincodeConfirmContinueButton() {
    return this.page
      .locator(
        '#GLUXConfirmClose:visible, input[aria-labelledby="GLUXConfirmClose-announce"]:visible, button[name="glowDoneButton"]:visible'
      )
      .first();
  }

  get pincodeErrorLabel() {
    return this.page
      .locator(
        '#GLUXZipError .a-alert-inline-error:visible, #GLUXZipError .a-alert-container:visible, #GLUXZipError:visible, #GLUXZipInvalidError:visible, #GLUXZipInputSection .a-alert-inline-error:visible, .a-popover-content .a-alert-error:visible'
      )
      .first();
  }

  get deliveryLocationLine() {
    return this.page.locator('#glow-ingress-line2').first();
  }

  get deliveryBlockMessage() {
    return this.page
      .locator(
        '#mir-layout-DELIVERY_BLOCK:visible, #deliveryBlockMessage:visible, #contextualIngressPtLabel_deliveryShortLine:visible'
      )
      .first();
  }

  get popoverCloseButton() {
    return this.page.locator('button[data-action="a-popover-close"]:visible').first();
  }

  get priceSelectors() {
    return [
      '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
      '#corePrice_feature_div .a-price .a-offscreen',
      '#apex_desktop .a-price .a-offscreen',
      '.priceToPay .a-offscreen',
      '#priceblock_ourprice',
      '#priceblock_dealprice'
    ];
  }
}

module.exports = ProductDetailsObject;
