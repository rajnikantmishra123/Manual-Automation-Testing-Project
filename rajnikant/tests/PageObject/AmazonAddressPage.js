/**
 * PageObject class stores ONLY locators/selectors for Amazon Address pages.
 */
const AmazonAddressPage = {
  // URLs
  addressesUrl: 'https://www.amazon.in/a/addresses',
  addAddressUrl: 'https://www.amazon.in/a/addresses/add',

  // Your Addresses page
  addAddressCard: '#ya-myab-address-add-link',

  // Add Address form fields
  fullNameInput: '#address-ui-widgets-enterAddressFullName',
  mobileInput: '#address-ui-widgets-enterAddressPhoneNumber',
  pinCodeInput: '#address-ui-widgets-enterAddressPostalCode',
  houseDetailsInput: '#address-ui-widgets-enterAddressLine1',
  areaInput: '#address-ui-widgets-enterAddressLine2',
  cityInput: '#address-ui-widgets-enterAddressCity',
  stateDropdown: '#address-ui-widgets-enterAddressStateOrRegion-dropdown-nativeId',
  addAddressButton:
    '#address-ui-widgets-form-submit-button input[type="submit"], input[aria-labelledby="address-ui-widgets-form-submit-button-announce"]',

  // Validation errors & confirmation modal
  errorMessages:
    '.a-alert-inline-error .a-alert-content, .a-alert-inline-warning .a-alert-content, #address-ui-widgets-enterAddressFullName-error, .a-alert-error .a-alert-content',
  saveOriginalAddressBtn: 'input[name="address-ui-widgets-saveOriginalOrSuggestedAddress"]'
};

module.exports = { AmazonAddressPage };
