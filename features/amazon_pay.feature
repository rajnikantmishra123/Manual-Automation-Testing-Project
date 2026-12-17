Feature: Amazon Pay wallet, gift card, and travel booking flows
  Automate positive and negative test cases on https://www.amazon.in/

  Background:
    Given I open "https://www.amazon.in/"
    When I click on Amazon Pay in the navigation bar

  @tc_01_negative_amazon_pay
  Scenario: Verify validation error when adding amount greater than 10000 to Amazon Pay wallet
    And I click on Add Money on the Amazon Pay page
    And I enter amount "10001" in the add money wallet input
    Then I should see the add money error message "please enter a valid amount"

  @tc_02_negative_amazon_pay
  Scenario: Verify error message when adding an invalid gift card code
    And I click on Add Gift Card on the Amazon Pay page
    And I enter gift card code "xyszararseavrru"
    And I click on Add to Amazon Pay wallet button
    Then I should see the gift card error message "invalid Gift Card"

  @tc_03_positive_amazon_pay
  Scenario: Verify flight search results from Mumbai to New Delhi
    And I click on "Flights" inside the travel section
    And I enter from location "Mumbai" and to location "New Delhi" for "Flights"
    And I click on search for "Flights"
    Then it should show the search results for "Flights"

  @tc_04_positive_amazon_pay
  Scenario: Verify bus search results from Mumbai to New Delhi
    And I click on "Bus" inside the travel section
    And I enter from location "Mumbai" and to location "New Delhi" for "Bus"
    And I click on search for "Bus"
    Then it should show the search results for "Bus"

  @tc_05_positive_amazon_pay
  Scenario: Verify train search results from Mumbai to New Delhi
    And I click on "Train" inside the travel section
    And I enter from location "Mumbai" and to location "New Delhi" for "Train"
    And I click on search for "Train"
    Then it should show the search results for "Train"
