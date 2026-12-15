Feature: Amazon Fire TV

  As a signed-in Amazon user
  I want to browse and configure Fire TV options
  So that I can choose the right streaming device for my television

  Background:
    Given the user is signed in and opens the Amazon Fire TV page

  @AMZ_FIRE_TV_TC01 @firetv @static @positive
  Scenario: AMZ_FIRE_TV_TC01 - Open Amazon Fire TV shopping page
    Then the Fire TV page or search page should contain Fire TV content

  @AMZ_FIRE_TV_TC02 @firetv @search @positive
  Scenario: AMZ_FIRE_TV_TC02 - Search for a Fire TV Stick
    When the user searches Fire TV for "Fire TV Stick"
    Then Fire TV Stick search results should be displayed

  @AMZ_FIRE_TV_TC03 @firetv @device @positive
  Scenario: AMZ_FIRE_TV_TC03 - Open the first Fire TV product result
    When the user searches Fire TV for "Fire TV Stick"
    And the user opens the first Fire TV search result
    Then the Fire TV product details page should be displayed

  @AMZ_FIRE_TV_TC04 @firetv @parameterized
  Scenario Outline: AMZ_FIRE_TV_TC04 - Search parameterized Fire TV devices
    When the user searches Fire TV for "<deviceName>"
    Then Fire TV search results should contain "<deviceName>"

    Examples:
      | deviceName      |
      | Fire TV Stick   |
      | Fire TV Stick 4K|
      | Fire TV Cube    |

  @AMZ_FIRE_TV_TC05 @firetv @datadriven @json
  Scenario: AMZ_FIRE_TV_TC05 - Data-driven Fire TV device search
    When the user executes Fire TV search for all datasets in "fireTvData.json"
    Then each Fire TV search dataset should produce its expected result

  @AMZ_FIRE_TV_TC06 @firetv @dynamic
  Scenario: AMZ_FIRE_TV_TC06 - Change Fire TV search dynamically
    When the user searches Fire TV for "Fire TV Stick"
    Then Fire TV Stick search results should be displayed
    When the user changes the Fire TV search to "Fire TV Cube"
    Then Fire TV search results should contain "Fire TV Cube"

  @AMZ_FIRE_TV_TC07 @firetv @remote @positive
  Scenario: AMZ_FIRE_TV_TC07 - Search Fire TV with Alexa Voice Remote
    When the user searches Fire TV for "Fire TV Stick with Alexa Voice Remote"
    Then Fire TV remote search results should be displayed

  @AMZ_FIRE_TV_TC08 @firetv @negative
  Scenario: AMZ_FIRE_TV_TC08 - Search for an unavailable Fire TV device
    When the user searches Fire TV for "zzzz-unavailable-fire-tv-device-zzzz"
    Then Amazon should show no relevant Fire TV device or a service response

  @AMZ_FIRE_TV_TC09 @firetv @sorting @positive
  Scenario: AMZ_FIRE_TV_TC09 - Sort Fire TV search results
    When the user searches Fire TV for "Fire TV Stick"
    And the user sorts Fire TV results by "Price: Low to High"
    Then sorted Fire TV Stick search results should be displayed
