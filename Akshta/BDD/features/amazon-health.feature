@health
Feature: Amazon Pay Health Insurance Age Validation

  Background:
    Given the user is on Amazon homepage for health insurance

  @Smoke @Dynamic @Functional
  Scenario: AMZ_HEALTH_TC01 Verify Health Insurance option is accessible
    When the user navigates to Health Insurance
    Then the Health Insurance page should open

  @Positive @Functional
  Scenario: AMZ_HEALTH_TC02 Verify user can select Myself option
    When the user navigates to Health Insurance
    And the user selects Myself
    Then Myself should be selected

  @Positive @Dynamic @Validation
  Scenario: AMZ_HEALTH_TC03 Verify age field accepts a valid age
    When the user navigates to Health Insurance
    And the user selects Myself
    And the user adds the selected member
    And the user enters age "25"
    And the user clicks Check Premium
    Then age 25 should be accepted

  @Negative @Validation
  Scenario: AMZ_HEALTH_TC04 Verify age field rejects an extremely large number
    When the user navigates to Health Insurance
    And the user selects Myself
    And the user adds the selected member
    And the user enters age "999"
    And the user clicks Check Premium
    Then the age validation message should be "Age should be 100 years or younger"

  @Negative @BoundaryValue
  Scenario: AMZ_HEALTH_TC05 Verify age field rejects zero
    When the user navigates to Health Insurance
    And the user selects Myself
    And the user adds the selected member
    And the user enters age "0"
    And the user clicks Check Premium
    Then the age validation message should be "Age should be 18 years or older"

  @Negative @DataDriven @Validation
  Scenario Outline: AMZ_HEALTH_TC06 Verify age field rejects alphabetic characters
    When the user navigates to Health Insurance
    And the user selects Myself
    And the user adds the selected member
    And the user enters age "<age>"
    And the user clicks Check Premium
    Then the age validation message should be "Please enter valid age"

    Examples:
      | age   |
      | ABCDE |

  @Negative @Validation
  Scenario: AMZ_HEALTH_TC07 Verify age field when left empty
    When the user navigates to Health Insurance
    And the user selects Myself
    And the user adds the selected member
    And the user enters age ""
    And the user clicks Check Premium
    Then the age validation message should be "Please enter age"
