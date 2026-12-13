Feature: Amazon Handloom and Handicrafts
  Verify category navigation, filters, and clearing filters while using the saved Amazon sign-in state.

  @Handloom @TC_01 @Positive
  Scenario: TC_01 Navigate to Handloom and Handicrafts through the All menu
    Given I open Handloom and Handicrafts through the All menu
    Then the Handloom page and signed-in Amazon account should be visible

  @Handloom @TC_02 @Static
  Scenario: TC_02 Verify Handloom category title and product cards
    Given I search Amazon for "handloom handicrafts"
    Then Handloom product cards and product images should be visible

  @Handloom @TC_03 @Positive
  Scenario: TC_03 Apply the Eligible for Pay On Delivery filter when available
    Given I search Amazon for "handloom handicrafts"
    When I apply the "Eligible for Pay On Delivery" filter if available
    Then the Handloom filter result should be handled correctly

  @Handloom @TC_04 @Positive
  Scenario: TC_04 Apply the Include Out of Stock filter when available
    Given I search Amazon for "handloom handicrafts"
    When I apply the "Include Out of Stock" filter if available
    Then the Handloom filter result should be handled correctly

  @Handloom @TC_05 @Negative
  Scenario: TC_05 Handle the Subscribe and Save filter when unavailable or empty
    Given I search Amazon for "handloom handicrafts"
    When I apply the "Subscribe & Save" filter if available
    Then the Handloom filter result should be handled correctly

  @Handloom @TC_06 @Parameterized
  Scenario: TC_06 Apply multiple available Handloom filters from JSON and Excel
    Given I search Amazon for "handloom handicrafts"
    When I apply Handloom filters from JSON file "TestData/handloomFilters.json"
    And I apply Handloom filters from Excel file "TestData/handloomFilters.xlsx"
    Then multiple Handloom filters should return matching products

  @Handloom @TC_07 @Positive
  Scenario: TC_07 Clear the selected Handloom filters
    Given I search Amazon for "handloom handicrafts"
    When I apply an available Handloom filter and clear it
    Then the Handloom results should return without selected filters
