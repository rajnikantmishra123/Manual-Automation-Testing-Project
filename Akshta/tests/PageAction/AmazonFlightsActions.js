const { expect } = require('@playwright/test');
const AmazonFlightsPage = require('../PageObject/AmazonFlightsPage');

const amazonBaseUrl = 'https://www.amazon.in/';
const amazonFlightsUrl = `${amazonBaseUrl}flights`;

class AmazonFlightsActions {
  constructor(page) {
    this.page = page;
    this.flightsPage = new AmazonFlightsPage(page);
    this.testData = null;
  }

  setTestData(testData) {
    if (!testData || typeof testData !== 'object') {
      throw new TypeError('Flight test data must be an object');
    }
    this.testData = testData;
  }

  // ------------------------------------------------------------------
  // Login
  // ------------------------------------------------------------------
  async openAmazonHomeAndEnsureLogin() {
    await this.flightsPage.openUrl(amazonBaseUrl);
    await this.flightsPage.accountNav.waitFor({ state: 'visible', timeout: 20000 });

    const accountText = await this.flightsPage.getText(this.flightsPage.accountNav);

    if (/sign in/i.test(accountText)) {
      console.log('\n>>> Please log in manually to your Amazon account in the browser window...');
      console.log('>>> (Do not close the browser window while the test is waiting.)\n');

      const deadline = Date.now() + 180000;
      let loggedIn = false;

      while (Date.now() < deadline) {
        if (this.page.isClosed()) {
          throw new Error(
            'Browser page was closed before manual login completed. ' +
              'Please keep the window open while logging in.'
          );
        }

        try {
          const locator = this.page.locator('#nav-link-accountList');
          const count = await locator.count();
          if (count > 0) {
            const text = (await locator.first().innerText()) || '';
            if (!/sign in/i.test(text)) {
              loggedIn = true;
              break;
            }
          }
        } catch (err) {
          const msg = err && err.message ? err.message : String(err);
          if (/Target page, context or browser has been closed|Target closed/i.test(msg)) {
            throw new Error(
              'Browser window was closed during login wait. ' +
                'Please do not close the browser window while the test is waiting for manual login.'
            );
          }
          if (!/Execution context was destroyed|Cannot find context/i.test(msg)) {
            throw err;
          }
        }

        await this._sleepWithPageCheck(1000);
      }

      if (!loggedIn) {
        throw new Error(
          'Manual login was not detected within the 3-minute window. ' +
            'Please log in to Amazon in the open browser window and rerun.'
        );
      }

      console.log('>>> Manual login detected! Continuing test execution...\n');
    }
  }

  async _sleepWithPageCheck(ms) {
    const pollMs = 200;
    const deadline = Date.now() + ms;
    while (Date.now() < deadline) {
      if (this.page.isClosed()) {
        throw new Error(
          'Browser window was closed during login wait. ' +
            'Please do not close the browser window while the test is waiting for manual login.'
        );
      }
      const remaining = Math.min(pollMs, deadline - Date.now());
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }
    }

  }

  _getFirstTextLine(text) {
    return (text || '').split(/\r?\n/).find((line) => line.trim())?.trim() || '';
  }

  async _waitForFlightResults() {
    const firstBookButton = this.page
      .locator('button')
      .filter({ hasText: /^Book$/ })
      .first();

    await firstBookButton.waitFor({ state: 'visible', timeout: 30000 });
    console.log('[search] Flight results loaded.');
  }

  async verifyFlightResultsLoaded() {
    const firstBookButton = this.page
      .locator('button')
      .filter({ hasText: /^Book$/ })
      .first();

    await expect(firstBookButton).toBeVisible({ timeout: 30000 });
  }

  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------
  async navigateToFlights(forceReload = false) {
    if (forceReload || !this.page.url().includes('/flights')) {
      await this.flightsPage.openUrl(amazonFlightsUrl);
    }
    await this.flightsPage.searchButton.waitFor({ state: 'visible', timeout: 20000 });
    await this.flightsPage.departureDateBox.waitFor({
      state: 'visible',
      timeout: 20000,
    });
  }

  async verifySearchWidgetLoaded() {
    await expect(this.flightsPage.oneWayLabel).toBeVisible();
    await expect(this.flightsPage.roundTripLabel).toBeVisible();
    await expect(this.flightsPage.fromBox).toBeVisible();
    await expect(this.flightsPage.toBox).toBeVisible();
    await expect(this.flightsPage.departureDateBox).toBeVisible();
    await expect(this.flightsPage.travellersBox).toBeVisible();
    await expect(this.flightsPage.searchButton).toBeVisible();
  }

 
  async clickFromBox() {
    console.log('[from] clicking From box...');
    await this._openAirportSearch(this.flightsPage.fromBox, '[from]');
    console.log('[from] airport search input is visible');
  }

  async clickToBox() {
    console.log('[to] clicking To box...');
    await this._openAirportSearch(this.flightsPage.toBox, '[to]');
    console.log('[to] airport search input is visible');
  }

  async _openAirportSearch(fieldLocator, logPrefix) {
    const input = this.flightsPage.airportSearchInput;
    const alreadyOpen = await input.isVisible().catch(() => false);

    if (alreadyOpen) {
      console.log(`${logPrefix} dropdown was already open — skipping click.`);
      return;
    }

    await this.flightsPage.click(fieldLocator);

    try {
      await input.waitFor({ state: 'visible', timeout: 15000 });
    } catch {
      console.log(`${logPrefix} dropdown did not open; retrying once.`);
      await this.page.keyboard.press('Escape');
      await this.flightsPage.waitForSeconds(0.5);
      await this.flightsPage.click(fieldLocator);
      await input.waitFor({ state: 'visible', timeout: 15000 });
    }
  }

  async verifyAirportDropdownOpened() {
    await expect(this.flightsPage.airportSearchInput).toBeVisible();
    await expect(this.flightsPage.dropdownHeading.first()).toBeVisible();
  }

  async typeAirportSearch(code) {
    const input = this.flightsPage.airportSearchInput;
    await input.click();
    await input.fill('');
    await input.type(code, { delay: 80 });
    await this.flightsPage.waitForSeconds(1.5);
  }

  async verifyAirportSuggestionVisible(code) {
    const option = this.flightsPage.getAirportOption(code);
    await expect(option).toBeVisible({ timeout: 15000 });
  }

  async selectFromAirport(code) {
    await this.clickFromBox();
    await this.typeAirportSearch(code);
    console.log(`[from] selecting suggestion for ${code}...`);
    await this.flightsPage.click(this.flightsPage.getAirportOption(code));
    await this.flightsPage.waitForSeconds(1);

    const fromText = await this.getFromText();
    console.log('[from] From box now shows:', JSON.stringify(fromText));
    if (!fromText.includes(code)) {
      console.log('[from] WARNING: From box does not contain', code);
    }
  }

  async selectToAirport(code) {
    await this.clickToBox();
    await this.typeAirportSearch(code);
    console.log(`[to] selecting suggestion for ${code}...`);
    await this.flightsPage.click(this.flightsPage.getAirportOption(code));
    await this.flightsPage.waitForSeconds(1);

    const toText = await this.getToText();
    console.log('[to] To box now shows:', JSON.stringify(toText));
    if (!toText.includes(code)) {
      console.log('[to] WARNING: To box does not contain', code);
    }

    // Date must be chosen for Search to fire. Only do it once.
    const dateText = await this.flightsPage
      .getText(this.flightsPage.departureDateBox)
      .catch(() => '');
    console.log(
      '[date] Before check, departure box shows:',
      JSON.stringify(this._getFirstTextLine(dateText))
    );
    if (!/\d/.test(dateText)) {
      await this.selectDepartureDate(7);
    }
  }

  async selectDepartureDate(dateOrDaysFromNow = 7) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let targetDate;

    if (typeof dateOrDaysFromNow === 'string') {
      const match = dateOrDaysFromNow.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) {
        throw new TypeError('Departure date must use YYYY-MM-DD format');
      }

      const [, year, month, day] = match;
      targetDate = new Date(Number(year), Number(month) - 1, Number(day));
      if (
        targetDate.getFullYear() !== Number(year) ||
        targetDate.getMonth() !== Number(month) - 1 ||
        targetDate.getDate() !== Number(day)
      ) {
        throw new RangeError(`Invalid departure date: ${dateOrDaysFromNow}`);
      }
    } else {
      if (!Number.isInteger(dateOrDaysFromNow) || dateOrDaysFromNow < 0) {
        throw new RangeError('daysFromNow must be a non-negative integer');
      }
      targetDate = new Date(today);
      targetDate.setDate(today.getDate() + dateOrDaysFromNow);
    }

    if (targetDate < today) {
      throw new RangeError(
        `Departure date must not be in the past: ${dateOrDaysFromNow}`
      );
    }

    console.log(
      typeof dateOrDaysFromNow === 'string'
        ? `[date] selecting departure date ${dateOrDaysFromNow}...`
        : `[date] selecting departure date ~${dateOrDaysFromNow} days ahead...`
    );
    const monthCalendar = this.page.locator(
      `#fl_lp_travel_date [id$="_${targetDate.getMonth()}-${targetDate.getFullYear()}"]`
    );
    if (!(await monthCalendar.isVisible())) {
      await this.flightsPage.click(this.flightsPage.departureDateBox);
      await this.flightsPage.waitForSeconds(0.8);
    }
    if (!(await monthCalendar.isVisible())) {
      await this.flightsPage.click(this.flightsPage.departureDateBox);
      await this.flightsPage.waitForSeconds(0.8);
    }
    await monthCalendar.waitFor({ state: 'visible', timeout: 15000 });

    const day = targetDate.getDate();
    const dayLabel = monthCalendar.getByText(String(day), { exact: true });
    const dayLabelCount = await dayLabel.count();
    if (dayLabelCount !== 1) {
      throw new Error(
        `Expected one calendar day label for ${dateOrDaysFromNow}, found ${dayLabelCount}`
      );
    }
    const cell = dayLabel.locator('xpath=ancestor::li[1]');
    await cell.waitFor({ state: 'visible', timeout: 10000 });

    console.log(
      `[date] clicking ${targetDate.getFullYear()}-${String(
        targetDate.getMonth() + 1
      ).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    );
    await cell.click();
    await this.flightsPage.waitForSeconds(0.8);

    const txt = await this.flightsPage.getText(
      this.flightsPage.departureDateBox
    );
    console.log(
      '[date] Departure box now shows:',
      JSON.stringify(this._getFirstTextLine(txt))
    );
    if (!/\d/.test(txt)) {
      throw new Error('Departure date was not selected');
    }

    if (targetDate) {
      const month = targetDate.toLocaleString('en-US', { month: 'short' });
      const dayText = String(targetDate.getDate());
      const selectedText = this._getFirstTextLine(txt);
      if (
        !selectedText.toLowerCase().includes(month.toLowerCase()) ||
        !new RegExp(`\\b${dayText}\\b`).test(selectedText) ||
        (/\b\d{4}\b/.test(selectedText) &&
          !selectedText.includes(String(targetDate.getFullYear())))
      ) {
        throw new Error(
          `Expected departure date ${dateOrDaysFromNow}, but the field shows "${selectedText}"`
        );
      }
    }
  }

  async verifyDepartureDate(date) {
    const match = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
      throw new TypeError('Departure date must use YYYY-MM-DD format');
    }

    const [, year, month, day] = match;
    const selectedDate = new Date(Number(year), Number(month) - 1, Number(day));
    if (
      selectedDate.getFullYear() !== Number(year) ||
      selectedDate.getMonth() !== Number(month) - 1 ||
      selectedDate.getDate() !== Number(day)
    ) {
      throw new RangeError(`Invalid departure date: ${date}`);
    }

    const selectedText = this._getFirstTextLine(
      await this.flightsPage.getText(this.flightsPage.departureDateBox)
    );
    const monthName = selectedDate.toLocaleString('en-US', { month: 'short' });
    expect(selectedText.toLowerCase()).toContain(monthName.toLowerCase());
    expect(selectedText).toMatch(new RegExp(`\\b${selectedDate.getDate()}\\b`));
    if (/\b\d{4}\b/.test(selectedText)) {
      expect(selectedText).toContain(String(selectedDate.getFullYear()));
    }
  }

  async clickSwapButton() {
    await this.flightsPage.click(this.flightsPage.swapIcon);
    await this.flightsPage.waitForSeconds(0.5);
  }

  async getFromText() {
    return (await this.flightsPage.getText(this.flightsPage.fromBox)).replace(/\s+/g, ' ').trim();
  }

  async getToText() {
    return (await this.flightsPage.getText(this.flightsPage.toBox)).replace(/\s+/g, ' ').trim();
  }

  async selectRoundTrip() {
    await this.flightsPage.click(this.flightsPage.roundTripLabel);
    await expect(this.flightsPage.roundTripRadio).toBeChecked();
  }

  async selectOneWay() {
    await this.flightsPage.click(this.flightsPage.oneWayLabel);
    await expect(this.flightsPage.oneWayRadio).toBeChecked();
  }

  async verifyReturnDateActive() {
    const text = await this.flightsPage.getText(this.flightsPage.returnDateBox);
    expect(text).not.toContain('Add Return');
  }

  async verifyReturnDateDisabled() {
    const text = await this.flightsPage.getText(this.flightsPage.returnDateBox);
    expect(text).toContain('Add Return');
  }

  async selectTravellersAndCabin(adults, cabinClass) {
    await this.flightsPage.click(this.flightsPage.travellersBox);
    await this.flightsPage.travellersPopup.waitFor({ state: 'visible', timeout: 10000 });
    await this.flightsPage.click(this.flightsPage.getAdultCountButton(adults));
    await this.flightsPage.click(this.flightsPage.getCabinLabel(cabinClass));
    await this.page.keyboard.press('Escape');
    await this.flightsPage.waitForSeconds(0.5);
  }

  async getTravellersSummary() {
    return (await this.flightsPage.getText(this.flightsPage.travellersBox)).replace(/\s+/g, ' ').trim();
  }

 
  async clickSearchButton() {
    const urlBefore = this.page.url();

    const btnVisible = await this.flightsPage.searchButton.isVisible().catch(() => false);
    const btnEnabled = await this.flightsPage.searchButton.isEnabled().catch(() => false);
    const btnDisabledAttr = await this.flightsPage.searchButton
      .first()
      .getAttribute('disabled')
      .catch(() => null);
    const btnAriaDisabled = await this.flightsPage.searchButton
      .first()
      .getAttribute('aria-disabled')
      .catch(() => null);

    console.log('[search] URL before:', urlBefore);
    console.log('[search] button visible:', btnVisible, '| enabled:', btnEnabled);
    console.log('[search] disabled attr:', btnDisabledAttr, '| aria-disabled:', btnAriaDisabled);
    console.log('[search] From =', JSON.stringify(await this.getFromText().catch(() => '')));
    console.log('[search] To   =', JSON.stringify(await this.getToText().catch(() => '')));
    console.log(
      '[search] Date =',
      JSON.stringify(
        this._getFirstTextLine(
          await this.flightsPage.getText(this.flightsPage.departureDateBox).catch(() => '')
        )
      )
    );

    if (!btnEnabled) {
      console.log('[search] >>> Button is DISABLED. A required field is missing. Not clicking.');
      return;
    }

    await this.flightsPage.click(this.flightsPage.searchButton);

    try {
      await this.page.waitForFunction(
        (before) => window.location.href !== before,
        urlBefore,
        { timeout: 15000 }
      );
      console.log('[search] URL changed to:', this.page.url());
      await this._waitForFlightResults();
      return;
    } catch {
      console.log('[search] URL did NOT change. Current URL:', this.page.url());
    }

    const sameCityErrorVisible = await this.flightsPage.sameCityError
      .isVisible()
      .catch(() => false);

    if (sameCityErrorVisible) {
      console.log('[search] Same-city validation appeared. Search was correctly blocked.');
      return;
    }

    console.log('[search] Retrying once after dismissing the open picker...');
    await this.page.keyboard.press('Escape');
    await this.flightsPage.waitForSeconds(0.5);
    await this.flightsPage.click(this.flightsPage.searchButton);

    await this.page.waitForFunction(
      (before) => window.location.href !== before,
      urlBefore,
      { timeout: 15000 }
    );
    console.log('[search] URL changed after retry to:', this.page.url());
    await this._waitForFlightResults();
  }

  async verifySameCityValidationError(expectedError) {
    await expect(this.flightsPage.sameCityError).toBeVisible({ timeout: 10000 });
    const actual = await this.flightsPage.getText(this.flightsPage.sameCityError);
    expect(actual).toContain(expectedError);
    expect(this.page.url()).toContain('/flights');
  }

  async verifyFlightOffersLoaded() {
    await expect(this.flightsPage.flightOfferPrompt).toBeVisible({
      timeout: 30000,
    });
    await expect(this.flightsPage.flightOfferYes).toBeVisible({
      timeout: 30000,
    });
    await expect(this.flightsPage.flightOfferNo).toBeVisible({
      timeout: 30000,
    });
  }

  async verifyNoMatchingAirport() {
    await expect(this.flightsPage.noAirportMessage).toBeVisible({
      timeout: 30000,
    });
    const message = await this.flightsPage.getText(
      this.flightsPage.noAirportMessage
    );
    expect(message).toMatch(/No city or airport found/i);
  }
}

module.exports = AmazonFlightsActions;