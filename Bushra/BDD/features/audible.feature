Feature: Amazon Audible audiobooks
  Verify Audible search, product pages, sorting, negative searches, and external test data.

  @TC_01 @Static
  Scenario: TC_01 Static Audible page and signed-in account
    Given I open the Amazon Audible page
    Then the Audible page and signed-in account should be visible

  @TC_02 @Positive
  Scenario: TC_02 Search Audible audiobooks
    Given I open the Amazon Audible page
    When I search Audible for "audible audiobook"
    Then Audible search results should be displayed

  @TC_03 @Dynamic
  Scenario: TC_03 Sort Audible results by price
    Given I open the Amazon Audible page
    When I search Audible for "audible audiobook"
    And I sort Audible results by price low to high
    Then Audible results should be sorted by increasing price

  @TC_04 @Positive
  Scenario: TC_04 Open an Audible product
    Given I open the Amazon Audible page
    When I search Audible for "The Psychology of Money"
    And I open the first Audible result
    Then the Audible product details should be displayed

  @TC_05 @Negative
  Scenario: TC_05 Search for an unknown Audible title
    Given I open the Amazon Audible page
    When I search Audible for "xyznoaudiblebook739999"
    Then no results should match the Audible search

  @TC_06 @Parameterized
  Scenario Outline: TC_06 Search Audible titles by keyword
    Given I open the Amazon Audible page
    When I search Audible for "<keyword>"
    Then Audible search results should be displayed

    Examples:
      | keyword                 |
      | The Psychology of Money |
      | atomic habits           |

  @TC_07 @DataDriven
  Scenario: TC_07 Search Audible titles from JSON and Excel
    Given I open the Amazon Audible page
    When I verify Audible searches from JSON file "TestData/audibleData.json"
    And I verify Audible searches from Excel file "TestData/audibleData.xlsx"
    Then all Audible data rows should have results
