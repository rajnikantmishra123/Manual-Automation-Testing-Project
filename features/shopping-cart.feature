Feature: Scenario 1 - ADD TO CART VALIDATION
Objective: Verify that the shopping cart behaves correctly when products are added, removed, restored, quantity-updated, and tested with external JSON and Excel data.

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
  Scenario: TC_04 [Dynamic] Remove all products from the cart
    Given my shopping cart has products ready
    When I remove all products from the cart
    Then the shopping cart should be empty and subtotal should be 0

  @TC_05 @Negative
  Scenario: TC_05 [Negative] Attempt to proceed to checkout with an empty cart
    Given my shopping cart is empty
    When I attempt to proceed to checkout with an empty cart
    But checkout should not proceed

  @TC_06 @Positive
  Scenario: TC_06 [Positive] Add a product to an empty cart and verify subtotal
    Given my shopping cart is empty
    When I add a product back to the cart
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
    When I add and remove products from JSON file "data/cartData.json"
    And I add and remove products from Excel file "data/cartData.xlsx" sheet "CartData"
    Then the shopping cart should be empty at the end
