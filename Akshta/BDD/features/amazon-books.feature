@books
Feature: Kindle eBooks and Bestsellers New Releases

  Background:
    Given the user is on Amazon homepage for books

  @Positive
  Scenario: TC_BOOK_001 Verify Kindle eBooks page
    When the user clicks Kindle eBooks in the navigation
    Then the Kindle eBooks page should display ebooks

  @Positive
  Scenario: TC_BOOK_002 Verify Bestsellers page content
    When the user clicks Bestsellers in the navigation
    And the user selects the Books category
    Then the Books bestseller list should display product information

  @Positive
  Scenario: TC_BOOK_003 Verify New Releases page
    When the user clicks New Releases in the navigation
    Then the New Releases page should display product information

  @Positive
  Scenario: TC_BOOK_004 Open Books category from top menu
    When the user clicks Books in the top navigation
    Then the Books category page should open

  @Positive
  Scenario: TC_BOOK_005 Search for a book by title
    When the user searches for book "The Alchemist"
    Then search results for "The Alchemist" should be displayed

  @Positive
  Scenario: TC_BOOK_006 Search for a book by author name
    When the user searches for book "Chetan Bhagat"
    Then search results for author "Chetan Bhagat" should be displayed

  @Positive
  Scenario: TC_BOOK_007 Filter book results by language
    When the user searches for book "fiction"
    And the user applies the English language filter
    Then English language results should be displayed

  @Positive
  Scenario: TC_BOOK_008 Sort book results by price low to high
    When the user searches for book "atomic habits"
    And the user sorts results by Price Low to High
    Then the first book should have the lowest visible price

  @Positive
  Scenario: TC_BOOK_009 Check book detail page information
    When the user searches for book "The Alchemist"
    And the user opens the first book result
    Then the book detail page should display title author price format rating and Add to Cart

  @Positive
  Scenario: TC_BOOK_010 Add a book to cart
    When the user searches for book "The Alchemist"
    And the user opens the first book result
    And the user adds the book to cart
    Then the cart count should increase and confirmation should be displayed

  @Positive
  Scenario: TC_BOOK_011 Use Kindle Unlimited filter on Kindle store
    When the user clicks Kindle eBooks in the navigation
    And the user applies the Kindle Unlimited filter
    Then every visible book should show the Kindle Unlimited tag

  @Negative
  Scenario: TC_BOOK_012 Search for a non-existent book
    When the user searches for book "zzxxqqww12345"
    Then the no-results message should be displayed

  @Negative
  Scenario: TC_BOOK_013 Try to add an out-of-stock book to cart
    When the user searches for book "currently unavailable book"
    And the user opens an unavailable book
    Then the unavailable message should be displayed and Add to Cart should not be available
