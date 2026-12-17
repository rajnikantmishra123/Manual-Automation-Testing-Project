const AmazonPayLocators = {
  amazonPayHomeUrl: 'https://www.amazon.in/amazonpay/home?ref_=nav_cs_apay',
  amazonPayUrlPattern: /\/amazonpay\/home|\/gp\/sva\/dashboard/,
  signInUrlPattern: /\/ap\/signin/,
  captchaHeading: 'h1:has-text("confirm you are human")',

  addMoney: {
    link: 'a[href*="/apay/landing/add-money"]',
    urlPattern: /\/apay\/landing\/add-money/,
    amountInput: 'input[name="addMoneyAmountValue"]:visible',
    errorMessage: 'p.errorMessage:visible',
  },

  addGiftCard: {
    link: 'a[href*="AddGiftCard"]',
    urlPattern: /\/apay-products\/gc\/claimCode|\/gp\/aw\/ya\/gcb/,
    claimCodeInput: 'input[name="claimCode"]:visible',
    submitButton: 'button.tux-button:visible',
    errorMessage: 'p.errorMessage:visible',
  },

  travelInput:
    '#a-page input:visible:not(#twotabsearchtextbox):not([type="submit"]):not([type="radio"]):not([type="checkbox"])',
  travelSuggestionItem: '#a-page div._32608d65:visible',

  travelModes: {
    Flights: {
      routeSelector: '#fl_lp_route',
      linkSelector: 'a[href*="/flights"][href*="apay_deskhome_Flights"]',
      urlPattern: /\/flights/,
      fromTrigger: '#fl_lp_route span.sizeMedium >> nth=0',
      toTrigger: '#fl_lp_route span.sizeMedium >> nth=1',
      searchButton: '#fl_lp_search button',
      resultUrlPattern: /\/flights\/results|\/flights\/search/,
      fromQueryFallback: 'Mumbai',
      toQueryFallback: 'New Delhi',
    },
    Bus: {
      routeSelector: '#bs_lp_route',
      linkSelector: 'a[href*="/bus-tickets"][href*="apay_deskhome_Buses"]',
      urlPattern: /\/bus-tickets/,
      fromTrigger: '#bs_lp_route div.sizeMedium, #bs_lp_route span.sizeMedium >> nth=0',
      toTrigger: '#bs_lp_route div.sizeMedium, #bs_lp_route span.sizeMedium >> nth=1',
      searchButton: '#bs_lp_search button',
      resultUrlPattern: /\/bus-tickets\/search/,
      fromQueryFallback: 'Mumbai',
      toQueryFallback: 'Delhi',
    },
    Train: {
      routeSelector: '#tr-lp-route',
      linkSelector: 'a[href*="/train-tickets"][href*="apay_deskhome_Trains"]',
      urlPattern: /\/train-tickets/,
      fromTrigger: '#tr-lp-route span.sizeLarge >> nth=0',
      toTrigger: '#tr-lp-route span.sizeLarge >> nth=1',
      searchButton: '#tr-lp-search button',
      resultUrlPattern: /\/train-tickets\/search/,
      fromQueryFallback: 'Mumbai',
      toQueryFallback: 'New Delhi',
    },
  },
};

module.exports = { AmazonPayLocators };
