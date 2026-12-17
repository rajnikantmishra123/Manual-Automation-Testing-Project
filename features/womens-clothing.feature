Feature: Scenario 2 - WOMEN'S CLOTHING VALIDATION
Objective: Verify Amazon.in Women's Clothing browsing, filtering, product details, cart add/remove, negative search, parameterized search, and external JSON/Excel data-driven tests across Chrome, Firefox, and WebKit.

  @TC_01 @Static
  Scenario: TC_01 [Static] Verify Amazon Women's Clothing page loads with all static UI elements
    Given I open the Amazon Women's Clothing page
    Then the Women's Clothing page should load with all main static elements visible

  @TC_02 @Positive
  Scenario: TC_02 [Positive] Search for women kurta and verify relevant products appear
    Given I open the Amazon homepage for Women's Clothing
    When I search Women's Clothing for "women kurta"
    Then matching Women's Clothing products with valid prices should be displayed

  @TC_03 @Dynamic
  Scenario: TC_03 [Dynamic] Sort women dress search results by Price Low to High
    Given I open the Amazon homepage for Women's Clothing
    When I search Women's Clothing for "women dress"
    And I sort the Women's Clothing results by Price Low to High
    Then sorted Women's Clothing products should appear dynamically

  @TC_04 @Dynamic
  Scenario: TC_04 [Dynamic] Open a Women's Clothing item, select size if needed, add to cart, and remove it
    Given I open the Amazon homepage for Women's Clothing
    When I search Women's Clothing for "women dupatta"
    And I open an available Women's Clothing product and add it to the cart
    Then the Women's Clothing product should be added and cleaned up from the cart

  @TC_05 @Negative
  Scenario: TC_05 [Negative] Search for a non-existent Women's Clothing keyword and verify no results
    Given I open the Amazon homepage for Women's Clothing
    When I search Women's Clothing for "xyznonexistentwomenskurti99999"
    Then no matching Women's Clothing products should be displayed

  @TC_06 @Parameterized
  Scenario Outline: TC_06 [Parameterized] Search multiple Women's Clothing categories and verify results
    Given I open the Amazon homepage for Women's Clothing
    When I search Women's Clothing for "<category>"
    Then matching Women's Clothing products with valid prices should be displayed

    Examples:
      | category     |
      | women kurti  |
      | women jeans  |

  @TC_07 @DataDriven @JSON @Excel
  Scenario: TC_07 [Data-Driven] Search Women's Clothing products using external JSON and Excel files
    Given I open the Amazon homepage for Women's Clothing
    When I verify Women's Clothing products from JSON file "data/womensData.json"
    And I verify Women's Clothing products from Excel file "data/womensData.xlsx" sheet "WomensData"
    Then all external Women's Clothing data rows should be verified
