Feature: Scenario 1 - ADD TO CART VALIDATION
Objective: Verify that the shopping cart behaves correctly when products are added, unchecked, re-checked, updated, and tested with external JSON and Excel data.

  @TC_01 @Static
  Scenario: TC_01 [Static] Verify Amazon homepage loads completely with all static UI elements
    Given I open the Amazon homepage
    Then the homepage should load completely with all main sections visible

  @TC_02 @Positive
  Scenario: TC_02 [Positive] Search for earphones and add one earphone to the cart
    Given I start with an empty shopping cart
    When I search for "earphones" and add it to the cart
    And I open the shopping cart page
    Then the product should be added to the cart

  @TC_03 @Dynamic
  Scenario: TC_03 [Dynamic] Add iPhone and a dress to the cart and verify all products appear
    Given I open the Amazon homepage
    When I search for "iPhone" and add it to the cart
    And I search for "dress" and add it to the cart
    And I open the shopping cart page
    Then all selected products should appear in the cart

  @TC_04 @Dynamic
  Scenario: TC_04 [Dynamic] Go to cart and uncheck all products so nothing is selected
    Given my shopping cart has products ready
    When I uncheck all products in the cart
    Then no products should be selected and subtotal should be 0

  @TC_05 @Negative
  Scenario: TC_05 [Negative] Click Proceed to Buy with all products unchecked and verify warning
    Given all products in my cart are unchecked
    When I click Proceed to Buy without selecting any product
    But checkout should not proceed

  @TC_06 @Positive
  Scenario: TC_06 [Positive] Re-check all products in cart and verify subtotal restores
    Given all products in my cart are unchecked
    When I check all products again in the cart
    Then the cart subtotal should update back above 0

  @TC_07 @Parameterized
  Scenario Outline: TC_07 [Parameterized] Increase quantity of each product in the cart and verify subtotal updates
    Given my shopping cart has products ready
    When I note the current cart count and subtotal
    And I increase each product quantity <times> time
    Then the cart quantity and subtotal should increase

    Examples:
      | times |
      | 1     |

  @TC_08 @DataDriven @JSON @Excel
  Scenario: TC_08 [Data-Driven] Add and remove products using external JSON and Excel files
    Given I start with an empty shopping cart
    When I add and remove products from JSON file "TestData/cartData.json"
    And I add and remove products from Excel file "TestData/cartData.xlsx"
    Then the shopping cart should be empty at the end
