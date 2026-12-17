const BasePage = require('../BaseClass/BasePage');

class AmazonFlightsPage extends BasePage {
  constructor(page) {
    super(page);

    // Amazon Header & Navigation
    this.accountNav = page.locator('#nav-link-accountList');
    this.amazonPayNav = page.locator('#nav-xshop a:has-text("Amazon Pay")');
    this.flightsLink = page.locator('a[href*="/flights"]');

    // Trip Type Radio Buttons & Labels
    this.oneWayRadio = page.locator('#radioId-oneWay-tripTypeRadio');
    this.oneWayLabel = page.locator('label[for="radioId-oneWay-tripTypeRadio"]');
    this.roundTripRadio = page.locator('#radioId-roundTrip-tripTypeRadio');
    this.roundTripLabel = page.locator('label[for="radioId-roundTrip-tripTypeRadio"]');

    // Route (From, Swap, To)
    this.routeContainer = page.locator('#fl_lp_route');
    this.fromBox = page.locator('#fl_lp_route > div:nth-child(1) > div > div > div').first();
    this.swapIcon = page.locator('#fl_lp_route > div:nth-child(2)');
    this.toBox = page.locator('#fl_lp_route > div:nth-child(3) > div > div > div').first();

    // Airport search input:
    // Removed the #fl_lp_route wrapper because Amazon's DOM structure
    // is no longer guaranteed to nest the input inside that container.
    // The input's own name attribute is far more stable.
    this.airportSearchInput = page.locator('input[name="searchText"]').first();

    // Dropdown heading for suggestions — also no longer anchored to #fl_lp_route.
    this.dropdownHeading = page.locator('h3').first();

    // Travel Dates
    this.departureDateBox = page.locator('#fl_lp_travel_date > div:nth-child(1) > div').first();
    this.returnDateBox = page.locator('#fl_lp_travel_date > div:nth-child(2) > div').first();

    // Travellers & Cabin Class
    this.travellersBox = page.locator('#fl_lp_travel_date + div > div > div').first();
    this.travellersPopup = page.locator('#fl_lp_tr_count_and_class');
    this.economyLabel = page.locator('label[for="radioId-E-undefined"]');
    this.premiumEconomyLabel = page.locator('label[for="radioId-P-undefined"]');
    this.businessLabel = page.locator('label[for="radioId-B-undefined"]');

    // Search Button & Validation Error
    this.searchButton = page.locator('#fl_lp_search button');
    this.sameCityError = page
      .locator('#fl_lp_route')
      .getByText("Departure and arrival cities can't be same");

    this.flightOfferPrompt = page.getByText(
      /Unlock exclusive offers for my mobile number/i
    ).first();
    this.flightOfferYes = page.getByText(/^Yes$/).first();
    this.flightOfferNo = page.getByText(/^No$/).first();
    this.noAirportMessage = page.getByText(
      /No city or airport found/i
    ).first();
  }

  getAirportOption(code) {
    // The suggestion items are <p> tags containing e.g. "DEL - Delhi ...".
    // Anchoring to #fl_lp_route was brittle, so we scope by text pattern only.
    return this.page
      .locator('p')
      .filter({ hasText: new RegExp(`^${code}\\s*-`, 'i') })
      .first();
  }

  getAdultCountButton(count) {
    return this.travellersPopup.locator(`button:text-is("${count}")`).first();
  }

  getCabinLabel(cabinClass) {
    const map = {
      Economy: this.economyLabel,
      'Premium Economy': this.premiumEconomyLabel,
      Business: this.businessLabel,
    };
    return map[cabinClass] || this.economyLabel;
  }
}

module.exports = AmazonFlightsPage;