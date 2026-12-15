Feature: Amazon Prime Video

  As a signed-in Amazon user
  I want to browse and search Prime Video content
  So that I can find movies or TV shows to watch

  Background:
    Given the user is signed in and opens the Amazon Prime Video page

  @AMZ_PRIME_VIDEO_TC01 @primevideo @static @positive
  Scenario: AMZ_PRIME_VIDEO_TC01 - Open Amazon Prime Video page
    Then the Prime Video page should contain streaming content

  @AMZ_PRIME_VIDEO_TC02 @primevideo @search @positive
  Scenario: AMZ_PRIME_VIDEO_TC02 - Search for a Prime Video series
    When the user searches Prime Video for "The Family Man"
    Then Prime Video search results should be displayed

  @AMZ_PRIME_VIDEO_TC03 @primevideo @content @positive
  Scenario: AMZ_PRIME_VIDEO_TC03 - Open the first Prime Video result
    When the user searches Prime Video for "The Family Man"
    And the user opens the first Prime Video search result
    Then the Prime Video details page should be displayed

  @AMZ_PRIME_VIDEO_TC04 @primevideo @parameterized
  Scenario Outline: AMZ_PRIME_VIDEO_TC04 - Search parameterized Prime Video content
    When the user searches Prime Video for "<title>"
    Then Prime Video search results should contain "<title>"

    Examples:
      | title         |
      | The Family Man|
      | Panchayat     |
      | Mirzapur      |

  @AMZ_PRIME_VIDEO_TC05 @primevideo @datadriven @json
  Scenario: AMZ_PRIME_VIDEO_TC05 - Data-driven Prime Video search
    When the user executes Prime Video search for all datasets in "primeVideoData.json"
    Then each Prime Video search dataset should produce its expected result

  @AMZ_PRIME_VIDEO_TC06 @primevideo @dynamic
  Scenario: AMZ_PRIME_VIDEO_TC06 - Change Prime Video search dynamically
    When the user searches Prime Video for "The Family Man"
    Then Prime Video search results should be displayed
    When the user changes the Prime Video search to "Panchayat"
    Then Prime Video search results should contain "Panchayat"

  @AMZ_PRIME_VIDEO_TC07 @primevideo @movie @positive
  Scenario: AMZ_PRIME_VIDEO_TC07 - Search for a Prime Video movie
    When the user searches Prime Video for "Drishyam"
    Then Prime Video movie search results should be displayed

  @AMZ_PRIME_VIDEO_TC08 @primevideo @negative
  Scenario: AMZ_PRIME_VIDEO_TC08 - Search for unavailable Prime Video content
    When the user searches Prime Video for "zzzz-unavailable-prime-video-content-zzzz"
    Then Prime Video should show no relevant content or a service response

  @AMZ_PRIME_VIDEO_TC09 @primevideo @category @positive
  Scenario: AMZ_PRIME_VIDEO_TC09 - Browse Prime Video movies
    When the user browses the Prime Video movies section
    Then Prime Video movies content should be displayed
