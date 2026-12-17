Feature: Amazon.in Customer Service (Last Navigation Tab)
  As a logged-in user on Amazon.in
  I want to open Customer Service from the header navigation, switch Help topic tabs dynamically, verify static Help labels, search help topics from Excel and JSON, and validate an invalid help query
  So that all 5 test cases of Scenario 5 (TS_05) are verified

  Background:
    Given the user is logged in on Amazon.in

  @Scenario5 @TS_05
  Scenario: Scenario 5 - Verify Customer Service (AMZ_M1_S5_TC01 to AMZ_M1_S5_TC05)
    # Test Case 1: AMZ_M1_S5_TC01 [Functional] - Open Customer Service tab
    When the user opens the Customer Service tab from the header navigation
    Then the Customer Service Help Hub should open cleanly

    # Test Case 2: AMZ_M1_S5_TC02 [Dynamic] - Switch between Help topic tabs
    When the user switches between "Subscriptions", "Amazon devices", and "Digital content" help tabs
    Then each selected Help topic tab should become active dynamically

    # Test Case 3: AMZ_M1_S5_TC03 [Static] - Check static Customer Service headings and search box
    Then the static Customer Service help headings and search bar should display properly

    # Test Case 4: AMZ_M1_S5_TC04 [Data-Driven] - Search Help topics from external Excel & JSON files
    When the user searches Help topics from Excel sheet "HelpTopics" in "test-data/amazon_test_data.xlsx"
    And searches Help topics from JSON file "test-data/amazon_test_data.json"
    Then Help content should display cleanly for all data-driven topics

    # Test Case 5: AMZ_M1_S5_TC05 [Negative] - Search invalid Help query
    When the user searches invalid Help query "xyz999invalidhelp" on Customer Service
    Then Customer Service should handle the invalid query cleanly without errors
