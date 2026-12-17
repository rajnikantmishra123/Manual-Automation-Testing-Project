Feature: Amazon.in Gift Cards
  As a logged-in user on Amazon.in
  I want to browse Gift Cards, switch designs and amounts dynamically, check static Store headings, test denominations from Excel and JSON, and validate missing image error handling
  So that all 5 test cases of Scenario 4 (TS_04) are verified

  Background:
    Given the user is logged in on Amazon.in

  @Scenario4 @TS_04
  Scenario: Scenario 4 - Verify Gift Cards (AMZ_M1_S4_TC01 to AMZ_M1_S4_TC05)
    # Test Case 1: AMZ_M1_S4_TC01 [Functional] - Open Gift Cards store and product page
    When the user opens the Gift Cards tab from the header navigation
    And opens a Gift Card product page
    Then the Gift Card customization form should open cleanly

    # Test Case 2: AMZ_M1_S4_TC02 [Dynamic] - Switch Gift Card design and amount dynamically
    When the user switches Gift Card design and amount dynamically
    Then the selected Gift Card design and amount should update dynamically

    # Test Case 3: AMZ_M1_S4_TC03 [Static] - Check static Gift Cards store headings
    Then the static "Gift Cards" and occasion headings should display properly

    # Test Case 4: AMZ_M1_S4_TC04 [Data-Driven] - Select Gift Card denominations from external Excel & JSON files
    When the user selects Gift Card amounts from Excel sheet "GiftCardAmounts" in "test-data/amazon_test_data.xlsx"
    And selects Gift Card amounts from JSON file "test-data/amazon_test_data.json"
    Then the Gift Card amount should update accurately for all data-driven denominations

    # Test Case 5: AMZ_M1_S4_TC05 [Negative] - Add Gift Card without required image
    When the user clicks Add to Cart on a personalized Gift Card without uploading an image
    Then a validation error message for missing Gift Card image should appear
