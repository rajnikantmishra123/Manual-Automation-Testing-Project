@functional_testcase
Feature: Amazon Flights Airport Autosuggest, Swap, Trip Toggles, Travellers and Same-City Validation

  Background:
    Given Excel test data is read from "tests/BaseClass/testData.xls"
    Given the user is logged into Amazon and on the Amazon Flights search widget

  @functional_testcase @positive @static
  Scenario: TC01 Verify Amazon Flights search widget loads with all key controls
    Then the Flights search widget should display One Way, Round Trip, From, To, Date, and Travellers

  @functional_testcase @positive @dynamic
  Scenario: TC02 Verify clicking From box opens airport search dropdown dynamically
    When the user clicks on the From airport box
    Then the airport search input and suggested cities list should open dynamically

  @functional_testcase @positive @parameterised @data_driven
  Scenario Outline: TC03_TC04 Verify dynamic airport autosuggest for From and To cities
    When the user enters airport code "<airportCode>" in the "<field>" box
    Then the airport suggestion for "<airportCode>" should appear dynamically

    Examples:
      | field | airportCode |
      | From  | DEL         |
      | To    | BOM         |

  @functional_testcase @positive @dynamic @data_driven
  Scenario: TC05 Verify Swap icon dynamically interchanges From and To airports
    When the user sets From and To airports from test data
    And the user clicks the Swap arrows icon
    Then the From and To airports should be interchanged dynamically

  @functional_testcase @positive @dynamic
  Scenario: TC06_TC07 Verify Round Trip activates Return date and One Way disables it
    When the user selects the Round Trip option
    Then the Return date field should become active
    When the user switches back to the One Way option
    Then the Return date field should revert to inactive state

  @functional_testcase @positive @dynamic @data_driven
  Scenario: TC08 Verify Travellers and Cabin Class selector updates count dynamically
    When the user updates Adults and Cabin Class from test data
    Then the Travellers summary should update dynamically

  @functional_testcase @positive @dynamic
  Scenario: TC12 Verify January departure date can be selected
    When the user selects departure date "2027-01-15"
    Then the selected departure date should be "2027-01-15"

  @functional_testcase @positive @dynamic
  Scenario: TC09 Verify Flight Offers banner loads dynamically
    Then promotional flight offer cards should render below the search widget

  @functional_testcase @negative @dynamic
  Scenario: TC11 Verify special characters in From box show no matching airports
    When the user enters airport code "@@@###" in the "From" box
    But no matching airports should appear

  @functional_testcase @negative @dynamic @data_driven
  Scenario: TC10 Verify validation error when selecting identical From and To airports
    When the user sets the same airport from test data for both From and To
    And the user clicks the Search Flights button
    But the system should block the same-city flight search
    But the user should see the same-city validation error message