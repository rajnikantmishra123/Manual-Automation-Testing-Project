Feature: Amazon Echo and Alexa

  As a signed-in Amazon user
  I want to browse Echo devices and Alexa features
  So that I can find the right compatible device or capability

  Background:
    Given the user is signed in and opens the Amazon Alexa page

  @AMZ_ALEXA_TC01 @alexa @static @positive
  Scenario: AMZ_ALEXA_TC01 - Open Alexa and Echo shopping page
    Then the Alexa or Echo page should contain Alexa or Echo content

  @AMZ_ALEXA_TC02 @alexa @search @positive
  Scenario: AMZ_ALEXA_TC02 - Search for an Echo Dot
    When the user searches Amazon for "Echo Dot"
    Then Echo Dot search results should be displayed

  @AMZ_ALEXA_TC03 @alexa @device @positive
  Scenario: AMZ_ALEXA_TC03 - Open the first Echo product result
    When the user searches Amazon for "Echo Dot"
    And the user opens the first Echo search result
    Then the Echo product details page should be displayed

  @AMZ_ALEXA_TC04 @alexa @parameterized
  Scenario Outline: AMZ_ALEXA_TC04 - Search parameterized Alexa devices
    When the user searches Amazon for "<deviceName>"
    Then search results should contain "<deviceName>"

    Examples:
      | deviceName  |
      | Echo Dot    |
      | Echo Pop    |
      | Echo Show   |

  @AMZ_ALEXA_TC05 @alexa @datadriven @json
  Scenario: AMZ_ALEXA_TC05 - Data-driven Alexa device search
    When the user executes Alexa search for all datasets in "alexaData.json"
    Then each Alexa search dataset should produce its expected result

  @AMZ_ALEXA_TC06 @alexa @dynamic
  Scenario: AMZ_ALEXA_TC06 - Change Alexa search dynamically
    When the user searches Amazon for "Echo Dot"
    Then Echo Dot search results should be displayed
    When the user changes the search to "Echo Pop"
    Then search results should contain "Echo Pop"

  @AMZ_ALEXA_TC07 @alexa @skills @positive
  Scenario: AMZ_ALEXA_TC07 - Search Alexa Skills
    When the user searches Amazon for "Alexa Skills"
    Then Alexa Skills related search results should be displayed

  @AMZ_ALEXA_TC08 @alexa @negative
  Scenario: AMZ_ALEXA_TC08 - Search for an unavailable Alexa device
    When the user searches Amazon for "zzzz-unavailable-alexa-device-zzzz"
    Then Amazon should show no relevant device or a service availability response

  @AMZ_ALEXA_TC09 @alexa @sorting @positive
  Scenario: AMZ_ALEXA_TC09 - Sort Echo search results
    When the user searches Amazon for "Echo Dot"
    And the user sorts search results by "Price: Low to High"
    Then sorted Echo Dot search results should be displayed
