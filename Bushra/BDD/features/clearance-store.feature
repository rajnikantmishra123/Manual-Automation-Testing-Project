Feature: Amazon Clearance Store
  Verify clearance navigation, categories, product details, filters, and external product data.

  @Clearance @TC_01 @Positive
  Scenario: TC_01 Navigate to the Clearance Store through the All menu
    Given I open the Clearance Store through the All menu
    Then the Clearance page and signed-in Amazon account should be visible

  @Clearance @TC_02 @Static
  Scenario: TC_02 Verify visible Clearance Store categories
    Given I open the Clearance Store through the All menu
    Then visible Clearance Store category names should be listed

  @Clearance @TC_03 @Positive
  Scenario: TC_03 Open Electronics clearance products
    Given I open the Clearance Store through the All menu
    When I select the "Electronics" Clearance category
    Then Clearance products should be displayed

  @Clearance @TC_04 @Parameterized
  Scenario Outline: TC_04 Browse clearance products by category
    Given I open the Clearance Store through the All menu
    When I select the "<category>" Clearance category
    Then Clearance products should be displayed

    Examples:
      | category       |
      | Beauty         |
      | Fashion        |
      | Home & Kitchen |

  @Clearance @TC_05 @Dynamic
  Scenario: TC_05 Verify product price, deal information, and rating where available
    Given I search Amazon for "clearance store electronics"
    Then Clearance product price and available deal or rating details should be visible

  @Clearance @TC_06 @Positive
  Scenario: TC_06 Apply available Clearance delivery and availability filters
    Given I search Amazon for "clearance store electronics"
    When I apply Clearance filters from JSON file "TestData/clearanceFilters.json"
    And I apply Clearance filters from Excel file "TestData/clearanceFilters.xlsx"
    Then the Clearance filter result should be handled correctly

  @Clearance @TC_07 @DataDriven
  Scenario: TC_07 Open Clearance products from JSON and Excel data
    Given I search Amazon for "clearance store electronics"
    When I verify Clearance product details from JSON file "TestData/clearanceProducts.json"
    And I verify Clearance product details from Excel file "TestData/clearanceProducts.xlsx"
    Then all Clearance product data rows should have valid details
