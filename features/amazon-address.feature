Feature: Amazon Address Management

  As a signed-in Amazon user
  I want to add and validate delivery addresses on Amazon India
  So that my orders are delivered to valid locations

  Background:
    Given the user is signed in and opens the Amazon Add Address page

  @AMZ_ADDR_TC01 @static @positive
  Scenario: AMZ_ADDR_TC01 - Add a valid address and verify it is saved
    When the user enters valid static address details from JSON
    And the user clicks on Add Address button
    Then the address should be saved and displayed in Your Addresses

  @AMZ_ADDR_TC02 @negative
  Scenario: AMZ_ADDR_TC02 - Leave all mandatory fields empty and submit
    When the user leaves all mandatory address fields empty
    And the user clicks on Add Address button
    But required field validation messages appears

  @AMZ_ADDR_TC03 @negative
  Scenario: AMZ_ADDR_TC03 - Enter invalid mobile number with less than 10 digits
    When the user enters address details with an invalid mobile number
    And the user clicks on Add Address button
    But the system should rejects the invalid mobile number

  @AMZ_ADDR_TC04 @datadriven @json
  Scenario: AMZ_ADDR_TC04 (JSON) - Data-driven address validation from JSON file
    When the user executes address form validation for all datasets in "data/addressData.json"
    Then each dataset from JSON should produce its expected validation result

  @AMZ_ADDR_TC04 @datadriven @excel
  Scenario: AMZ_ADDR_TC04 (Excel) - Data-driven address validation from Excel file
    When the user executes address form validation for all datasets in Excel "data/addressData.xlsx"
    Then each dataset from Excel should produce its expected validation result

  @AMZ_ADDR_TC05 @parameterized
  Scenario Outline: AMZ_ADDR_TC05 - Parameterized address submission with different valid combinations
    When the user enters "<fullName>", "<mobile>", "<pinCode>", "<houseDetails>", "<area>" and "<city>"
    And the user clicks on Add Address button
    Then the address for "<fullName>" should be saved and displayed in Your Addresses

    Examples:
      | fullName     | mobile     | pinCode | houseDetails              | area           | city      |
      | Aarav Sharma | 9876543211 | 400001  | Flat 12, Ocean View       | Fort           | Mumbai    |
      | Kavita Nair  | 9822334455 | 110001  | House 45, Connaught Place | Janpath Road   | New Delhi |

  @AMZ_ADDR_TC06 @dynamic
  Scenario: AMZ_ADDR_TC06 - Change PIN code dynamically and verify updated location
    When the user enters first valid PIN code "400001"
    Then the location should reflect city "MUMBAI" and state "MAHARASHTRA"
    When the user changes the PIN code to "110001"
    Then the location should update to city "NEW DELHI" and state "DELHI"

  @AMZ_ADDR_TC07 @negative
  Scenario: AMZ_ADDR_TC07 - Enter invalid PIN code with less than 6 digits
    When the user enters address details with an invalid PIN code
    And the user clicks on Add Address button
    But the system should displays an invalid PIN code error message
