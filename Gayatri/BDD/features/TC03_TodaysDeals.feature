Feature: Amazon.in Today's Deals
  As a logged-in user on Amazon.in
  I want to open Today's Deals, switch deal filter bubbles dynamically, check static headings, test deal categories from Excel and JSON, and verify invalid search handling
  So that all 5 test cases of Scenario 3 (TS_03) are verified

  Background:
    Given the user is logged in on Amazon.in

  @Scenario3 @TS_03
  Scenario: Scenario 3 - Verify Today's Deals (AMZ_M1_S3_TC01 to AMZ_M1_S3_TC05)
    # Test Case 1: AMZ_M1_S3_TC01 [Functional] - Open Today's Deals tab
    When the user opens the Today's Deals tab from the header navigation
    Then deal product cards should load cleanly on Today's Deals

    # Test Case 2: AMZ_M1_S3_TC02 [Dynamic] - Switch between deal filter bubbles
    When the user switches between "Lightning Deals" and "Mobiles" deal filters
    Then the deal filter state and deal cards should update dynamically

    # Test Case 3: AMZ_M1_S3_TC03 [Static] - Check static Today's Deals headings
    Then the static "Today's Big Deals" and deal filter labels should display properly

    # Test Case 4: AMZ_M1_S3_TC04 [Data-Driven] - Filter deals by categories from external Excel & JSON files
    When the user filters Today's Deals with categories from Excel sheet "DealCategories" in "test-data/amazon_test_data.xlsx"
    And filters Today's Deals with categories from JSON file "test-data/amazon_test_data.json"
    Then filtered deals should display for all data-driven categories

    # Test Case 5: AMZ_M1_S3_TC05 [Negative] - Search invalid deal keyword
    When the user searches for invalid deal keyword "xyz999invaliddeal" from Today's Deals
    Then a "No results" deal search message should display
