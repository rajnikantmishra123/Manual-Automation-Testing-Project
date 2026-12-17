Feature: Amazon.in Product Details Page (PDP)
  As a logged-in user on Amazon.in
  I want to open a product page, switch variants, check static headings, and validate delivery pincodes
  So that all 5 test cases of Scenario 1 (TS_01) are verified
  
  Background:
    Given the user is logged in on Amazon.in

  @Scenario1 @TS_01
  Scenario: Scenario 1 - Verify Product Details Page (AMZ_M1_S1_TC01 to AMZ_M1_S1_TC05)
    # Test Case 1: AMZ_M1_S1_TC01 [Functional] - Open a product page
    When the user searches for "I phone 18 pro" on Amazon
    And clicks a product from the search results
    Then the product page should open with the Add to Cart button

    # Test Case 2: AMZ_M1_S1_TC02 [Dynamic] - Switch product color/size variant
    When the user switches to another available Color or Size variant towards "Blue"
    Then the product image and price or variant details should update dynamically

    # Test Case 3: AMZ_M1_S1_TC03 [Static] - Check static headings on product page
    When the user scrolls down the product page
    Then the "About this item" and "Customer reviews" static headings should display properly

    # Test Case 4: AMZ_M1_S1_TC04 [Data-Driven] - Check delivery with valid pincodes from external Excel & JSON files
    When the user checks delivery for valid pincodes from Excel sheet "DeliveryPincodes" in "test-data/amazon_test_data.xlsx"
    And checks delivery for valid pincodes from JSON file "test-data/amazon_test_data.json"
    Then delivery date and location should display for all data-driven pincodes

    # Test Case 5: AMZ_M1_S1_TC05 [Negative] - Enter invalid pincode
    When the user enters invalid pincode "000000" in Deliver to and clicks Apply
    Then an invalid pincode error message "Enter a valid pincode" should appear
