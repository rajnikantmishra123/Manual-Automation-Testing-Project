const AmazonAlexaPage = {
  alexaUrl: 'https://www.amazon.in/b?node=14172468031',
  searchUrl: 'https://www.amazon.in/s',
  searchInput: '#twotabsearchtextbox',
  searchSubmit: '#nav-search-submit-button',
  searchResults: '[data-component-type="s-search-result"], .s-result-item',
  searchResultTitle: '[data-component-type="s-search-result"] h2',
  searchResultLink: '[data-component-type="s-search-result"] a.a-link-normal[href*="/dp/"]',
  sortDropdown: '#s-result-sort-select',
  echoDotText: 'Echo Dot',
  alexaText: 'Alexa'
};

module.exports = { AmazonAlexaPage };
