const AMAZON_HOST_PATTERN = /(^|\.)amazon\.in$/i;
const AMAZON_AUTH_PATH_PATTERN = /^\/ap\/(?:signin|cvf)(?:\/|$)/i;

function isAuthenticatedAmazonUrl(urlValue, expectedPathPattern) {
  try {
    const url = new URL(urlValue);
    return (
      AMAZON_HOST_PATTERN.test(url.hostname) &&
      !AMAZON_AUTH_PATH_PATTERN.test(url.pathname) &&
      expectedPathPattern.test(url.pathname)
    );
  } catch {
    return false;
  }
}

async function waitForAuthenticatedAmazonUrl(
  page,
  expectedPathPattern,
  label,
  timeout = 180000
) {
  if (isAuthenticatedAmazonUrl(page.url(), expectedPathPattern)) return;

  console.log(
    `Complete Amazon sign-in or verification for ${label} in the visible browser.`
  );
  await page.waitForURL(
    (url) => isAuthenticatedAmazonUrl(url.href, expectedPathPattern),
    { waitUntil: 'domcontentloaded', timeout }
  );
}

module.exports = {
  isAuthenticatedAmazonUrl,
  waitForAuthenticatedAmazonUrl,
};
