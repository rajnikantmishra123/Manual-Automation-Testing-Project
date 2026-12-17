@customer-reviews
Feature: Amazon customer reviews
  Verify that customers can open, filter, search, and sort Amazon.in reviews.

  Background:
    Given I am on Amazon.in customer review pages

  @TS_03_TC_01 @positive
  Scenario: Open reviews for a product matching the search
    When I open customer reviews for "headphones"
    Then the customer review page should be available

  @TS_03_TC_02 @negative
  Scenario: Show an empty state for a non-matching keyword
    When I search Amazon for the invalid keyword "zzp99momtcn123"
    Then Amazon should show no search results

  @TS_03_TC_03 @parameterized
  Scenario Outline: Filter customer reviews by star rating
    When I open customer reviews for "headphones"
    And I filter reviews to <stars> stars
    Then all shown reviews should have <stars> stars or an empty state should be shown

    Examples:
      | stars |
      | 1     |
      | 3     |
      | 5     |

  @TS_03_TC_04 @data-driven
  Scenario Outline: Search for reviews using different product keywords
    When I search Amazon reviews for "<keyword>"
    Then Amazon should show search results for "<keyword>"

    Examples:
      | keyword       |
      | headphones    |
      | wireless mouse|
      | smartphone    |

  @TS_03_TC_05 @bdd
  Scenario: Sort customer reviews by most recent
    When I open customer reviews for "headphones"
    And I sort reviews by most recent
    Then reviews should be ordered from newest to oldest
