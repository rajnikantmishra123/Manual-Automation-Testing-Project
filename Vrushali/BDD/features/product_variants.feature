Feature: Amazon product size and colour variants
  Verify variant selection and availability on Amazon.in product pages.

  Background:
    Given I open Amazon.in for product variant testing

  @TS_02_TC_01 @positive
  Scenario: Select an available shoe size
    When I search for "men running shoes" and open the product with ASIN "B01N54ZM9W"
    And I select an available size
    Then the selected size should be an available option
    And the Add to Cart and Buy Now controls should be visible

  @TS_02_TC_02 @negative
  Scenario: Prevent selection of an unavailable shoe size
    When I look for an unavailable size in "men running shoes" search results
    Then the unavailable size should be blocked from selection

  @TS_02_TC_03 @parameterized
  Scenario Outline: Select an available colour variant
    When I search for "men cotton t shirt" and open the product with ASIN "B0BYJYYXTV"
    And I select available colour number <index>
    Then the selected colour should match the chosen available option

    Examples:
      | index |
      | 0     |
      | 1     |
      | 2     |

  @TS_02_TC_04 @data-driven
  Scenario Outline: Validate size and colour combinations from test data
    When I search for "men cotton t shirt" and open the product with ASIN "B0BYJYYXTV"
    And I validate the "<colour>" colour and "<size>" size as "<availability>"
    Then the colour and size should match the expected availability

    Examples:
      | colour      | size | availability |
      | OLIVE GREEN | XL   | available    |
      | WHITE       | XL   | available    |
      | YELLOW      | S    | available    |
      | LIGHT BLUE  | XL   | unavailable  |

  @TS_02_TC_05 @bdd
  Scenario: Refresh variant information after switching colour
    When I search for "men cotton t shirt" and open the product with ASIN "B0BYJYYXTV"
    And I switch to the available colour "WHITE"
    Then the displayed variant information should match the new colour
