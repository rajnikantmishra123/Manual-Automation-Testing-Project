@product
Feature: Amazon Product Details Page

  Background:
    Given the user is on Amazon homepage

  @positive @smoke
  Scenario: AMZ_PROD_TC01 Verify product details page opens
    When the user searches for "Samsung Galaxy S24" and selects the first product
    Then the product details page should open
    And the product title should be displayed
    And the product image should be displayed
    And the product price should be displayed
    And the product description should be available
    And the product rating should be displayed if available
    And delivery information should be displayed if available

  @positive @functional @dynamic
  Scenario: AMZ_PROD_TC02 Verify product title is displayed
    When the user searches for "Samsung Galaxy S24" and selects the first product
    Then the product title should be displayed

  @positive @functional @dynamic
  Scenario: AMZ_PROD_TC03 Verify product price is displayed
    When the user searches for "Samsung Galaxy S24" and selects the first product
    Then the product price should be displayed

  @positive @functional @dynamic
  Scenario: AMZ_PROD_TC04 Verify product image is displayed
    When the user searches for "Samsung Galaxy S24" and selects the first product
    Then the product image should be displayed

  @negative @validation
  Scenario: AMZ_PROD_TC05 Verify invalid product URL handling
    When the user opens invalid product URL "https://www.amazon.in/dp/INVALID12345" in a new tab
    Then Amazon should handle the invalid product URL gracefully

  @negative @functional
  Scenario: AMZ_PROD_TC06 Verify unavailable product handling
    When the user opens invalid product URL "https://www.amazon.in/dp/INVALID12345" in a new tab
    Then unavailable product handling should be graceful
