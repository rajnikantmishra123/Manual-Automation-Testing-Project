@search-filters
Feature: Amazon search filters
  Verify brand, price, rating, and sort controls on Amazon.in search results.

  Background:
    Given I am on Amazon.in search results

  @TS_05_TC_01 @positive
  Scenario: Filter wireless mouse search results by Logitech brand
    When I search for "wireless mouse" and filter by brand "Logitech"
    Then the "Logitech" filter should be active
    And all organic search results should include "Logitech"

  @TS_05_TC_02 @negative
  Scenario: Reject a reversed headphone price range
    When I search for "headphones"
    And I submit the reversed price range from 5000 to 1000
    Then Amazon should not apply the reversed price range

  @TS_05_TC_03 @parameterized
  Scenario Outline: Sort wireless mouse results by price
    When I search for "wireless mouse" and sort prices "<direction>"
    Then organic product prices should be sorted "<direction>"

    Examples:
      | direction  |
      | ascending  |
      | descending |

  @TS_05_TC_04 @data-driven
  Scenario Outline: Apply brand, price, and rating filters from test data
    When I search for "<keyword>"
    And I apply brand "<brand>", price range <minimum> to <maximum>, and rating <rating> stars
    Then the brand, price, and rating filters should remain active
    And all matching products should satisfy the selected filters

    Examples:
      | keyword       | brand   | minimum | maximum | rating |
      | wireless mouse| Logitech| 500     | 5000    | 4      |

  @TS_05_TC_05 @bdd
  Scenario: Remove Logitech while retaining the customer rating filter
    When I search for "wireless mouse" and filter by brand "Logitech"
    And I filter by customer rating "4 Stars & Up"
    And I remove the "Logitech" brand filter
    Then the "Logitech" filter should be inactive
    And the "4 Stars & Up" filter should remain active
