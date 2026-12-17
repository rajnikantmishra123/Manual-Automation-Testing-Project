Feature: Amazon.in My Profile & Browsing History
  As a logged-in user on Amazon.in
  I want to open My Profile, switch preference sections dynamically, verify static headings, test profile sections from Excel and JSON, and validate an invalid profile route
  So that all 5 test cases of Scenario 2 (TS_02) are verified

  Background:
    Given the user is logged in on Amazon.in

  @Scenario2 @TS_02
  Scenario: Scenario 2 - Verify My Profile & Browsing History (AMZ_M1_S2_TC01 to AMZ_M1_S2_TC05)
    # Test Case 1: AMZ_M1_S2_TC01 [Functional] - Open My Profile and Browsing History
    When the user opens the My Profile page on Amazon
    And opens View or edit your browsing history from My Profile
    Then the My Profile and Browsing History pages should open cleanly

    # Test Case 2: AMZ_M1_S2_TC02 [Dynamic] - Switch profile preference accordions dynamically
    When the user switches between "Preferred department", "Height and weight", and "Age group" sections on My Profile
    Then the profile preference details should expand dynamically

    # Test Case 3: AMZ_M1_S2_TC03 [Static] - Check static My Profile headings
    Then the static "Your Profile", "About you", and "Department preferences" headings should display properly

    # Test Case 4: AMZ_M1_S2_TC04 [Data-Driven] - Verify profile sections from external Excel & JSON files
    When the user verifies profile sections from Excel sheet "ProfileSections" in "test-data/amazon_test_data.xlsx"
    And verifies profile sections from JSON file "test-data/amazon_test_data.json"
    Then all data-driven profile sections should expand cleanly

    # Test Case 5: AMZ_M1_S2_TC05 [Negative] - Open unsupported profile management route
    When the user navigates to an unsupported profile route "https://www.amazon.in/manage-profiles"
    Then a clean "Looking for something?" fallback message should display






























