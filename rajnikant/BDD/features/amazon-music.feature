Feature: Amazon Music

  As a signed-in Amazon user
  I want to browse and search Amazon Music
  So that I can find songs, artists, albums, and podcasts

  Background:
    Given the user opens the Amazon Music page

  @AMZ_MUSIC_TC01 @music @static @positive
  Scenario: AMZ_MUSIC_TC01 - Open Amazon Music page
    Then the Amazon Music page should contain music or sign-in content

  @AMZ_MUSIC_TC02 @music @search @positive
  Scenario: AMZ_MUSIC_TC02 - Search for an artist
    When the user searches Amazon Music for "Arijit Singh"
    Then Amazon Music search results should be displayed

  @AMZ_MUSIC_TC03 @music @content @positive
  Scenario: AMZ_MUSIC_TC03 - Open the first Amazon Music result
    When the user searches Amazon Music for "Arijit Singh"
    And the user opens the first Amazon Music search result
    Then the Amazon Music details page should be displayed

  @AMZ_MUSIC_TC04 @music @parameterized
  Scenario Outline: AMZ_MUSIC_TC04 - Search parameterized Amazon Music content
    When the user searches Amazon Music for "<searchTerm>"
    Then Amazon Music search results should contain "<searchTerm>"

    Examples:
      | searchTerm   |
      | Arijit Singh |
      | Lata Mangeshkar |
      | Bollywood    |

  @AMZ_MUSIC_TC05 @music @datadriven @json
  Scenario: AMZ_MUSIC_TC05 - Data-driven Amazon Music search
    When the user executes Amazon Music search for all datasets in "amazonMusicData.json"
    Then each Amazon Music search dataset should produce its expected result

  @AMZ_MUSIC_TC06 @music @dynamic
  Scenario: AMZ_MUSIC_TC06 - Change Amazon Music search dynamically
    When the user searches Amazon Music for "Arijit Singh"
    Then Amazon Music search results should be displayed
    When the user changes the Amazon Music search to "Bollywood"
    Then Amazon Music search results should contain "Bollywood"

  @AMZ_MUSIC_TC07 @music @podcast @positive
  Scenario: AMZ_MUSIC_TC07 - Search for a podcast
    When the user searches Amazon Music for "podcast"
    Then Amazon Music podcast results should be displayed

  @AMZ_MUSIC_TC08 @music @negative
  Scenario: AMZ_MUSIC_TC08 - Search for unavailable music
    When the user searches Amazon Music for "zzzz-unavailable-amazon-music-zzzz"
    Then Amazon Music should show no relevant content or a sign-in response

  @AMZ_MUSIC_TC09 @music @browse @positive
  Scenario: AMZ_MUSIC_TC09 - Browse Amazon Music podcasts
    When the user browses the Amazon Music podcasts section
    Then Amazon Music podcasts content should be displayed
