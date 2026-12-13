Feature: Amazon Pay Mobile Recharge Functionality

  Background:
    Given User navigates to Amazon homepage
    And User navigates to Amazon Pay section

  @Dynamic @Positive @Smoke @Functional
  Scenario: AMZ_PAY_TC01 Verify Mobile Recharge option is accessible
    When User clicks on Mobile Recharge link
    Then Mobile Recharge page should be displayed

  @Dynamic @Positive @Regression @DataDriven
  Scenario Outline: AMZ_PAY_TC02 Verify mobile number field accepts a valid 10-digit mobile number
    And User clicks on Mobile Recharge link
    When User enters mobile number "<mobileNumber>"
    Then User should be allowed to proceed to the next step

    Examples:
      | mobileNumber |
      | 9876543210   |

  @Dynamic @Negative @Validation
  Scenario: AMZ_PAY_TC03 Verify invalid mobile number after entering a valid number
    And User clicks on Mobile Recharge link
    When User enters mobile number "9876543210"
    Then User should be allowed to proceed to the next step
    When User enters invalid mobile number "ABCDEFGHIJ"
    Then User should see validation message "Please enter a 10-digit mobile number."

  @Dynamic @Negative @Validation @DataDriven @BoundaryValue
  Scenario Outline: AMZ_PAY_TC04 Verify validation messages for invalid mobile number inputs
    And User clicks on Mobile Recharge link
    When User enters mobile number "<inputType>"
    And User clicks on Continue button
    Then User should see validation message "<expectedMessage>"

    Examples:
      | inputType   | expectedMessage                             |
      | ABCDEFGHIJ  | Please enter a 10-digit mobile number |
      | @#$%&*      | Please enter a 10-digit mobile number |
      | 987654321   | Please enter a 10-digit mobile number |
      | 98765432101 |                                       |

  @Dynamic @Negative @Validation @NegativeTesting
  Scenario: AMZ_PAY_TC07 Verify validation when the mobile number field is left empty
    And User clicks on Mobile Recharge link
    When User clicks on Continue button without entering mobile number
    Then the empty mobile number should not proceed