const AmazonMusicPage = {
  musicUrl: 'https://music.amazon.in/',
  searchUrl: 'https://music.amazon.in/search',
  podcastUrl: 'https://music.amazon.in/podcasts',
  searchInput: 'input[type="search"], input[placeholder*="Search" i]',
  searchResultLink: 'a[href*="/albums/"], a[href*="/artists/"], a[href*="/songs/"], a[href*="/podcasts/"]',
  searchResultTitle: '[class*="title" i], [class*="name" i], h1, h2, h3'
};

module.exports = { AmazonMusicPage };
