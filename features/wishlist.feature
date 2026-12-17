@wishlist
Feature: Amazon wishlist
  Verify that saved Amazon.in products can be added, retained, and removed.

  Background:
    Given I am signed in to Amazon.in and have opened my test list

  @TS_04_TC_01 @positive
  Scenario: Add a wireless mouse to the test list
    When I add a wireless mouse product to my test list
    Then the product should appear in my test list exactly once

  @TS_04_TC_02 @negative
  Scenario: Require a name when creating a wishlist
    When I try to create a wishlist without a name
    Then Amazon should show a required list name validation message

  @TS_04_TC_02 @negative @duplicate
  Scenario: Do not add the same product twice
    Given a wireless mouse product is already in my test list
    When I add that product to my test list again
    Then the product should appear in my test list exactly once

  @TS_04_TC_03 @parameterized
  Scenario: Remove one selected product and restore the fixture
    Given two different fixture products are in my test list
    When I remove the first fixture product
    Then the first fixture product should be absent
    And the other fixture product should remain saved
    And the first fixture product should be restored to my test list

  @TS_04_TC_04 @data-driven
  Scenario Outline: Add products from wishlist test data
    When I ensure the "<search term>" product is saved in my test list
    Then that product should appear in my test list exactly once

    Examples:
      | search term                  |
      | wireless mouse               |
      | spiral notebook              |
      | stainless steel water bottle |

  @TS_04_TC_05 @bdd
  Scenario: Keep a saved notebook after refreshing the list
    Given a notebook is saved in my test list
    When I refresh the test list
    Then the notebook should still appear exactly once
