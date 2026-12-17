const AmazonPrimeVideoPage = {
  primeVideoUrl: 'https://www.primevideo.com/region/eu/storefront',
  searchUrl: 'https://www.primevideo.com/search/ref=av_nav_search',
  searchInput: 'input[type="search"], input[placeholder*="Search" i]',
  searchResults: '[data-testid*="search"], a[href*="/detail/"], a[href*="/dp/"]',
  searchResultTitle: '[data-testid*="title"], h2, h3',
  searchResultLink: 'a[href*="/detail/"], a[href*="/dp/"]',
  moviesUrl: 'https://www.primevideo.com/storefront/movie/ref=atv_nb_lclMovies'
};

module.exports = { AmazonPrimeVideoPage };
