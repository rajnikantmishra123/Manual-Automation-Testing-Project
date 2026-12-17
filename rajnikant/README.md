# Amazon Address Management - BDD Automation

## Folder Structure (Matching Team Standard)
- `BDD/`
  - `features/amazon-address.feature` — Gherkin test cases (`AMZ_ADDR_TC01` to `AMZ_ADDR_TC07`)
  - `Hooks/hooks.js` — Browser setup/teardown + loads `auth-state.json`
  - `StepDefinitions/amazonAddress.steps.js` — Step definitions
- `reports/` — Timestamped Cucumber HTML dashboard and JSON for each execution
- `screenshots/` — Failure screenshots
- `videos/` — Playwright video recording for every Cucumber scenario
- `scripts/saveAuth.js` — One-time Amazon login script to save `auth-state.json`
- `TestData/` — `addressData.json` and `addressData.xlsx`
- `tests/`
  - `BaseClass/BasePage.js` — Common reusable Playwright browser actions
  - `PageObject/AmazonAddressPage.js` — Locators for Amazon Address pages
  - `PageAction/AmazonAddressActions.js` — Page action methods extending `BasePage`
- `util/`
  - `dataReader.js` — Reads JSON (`readJsonData`) and Excel (`readExcelData`) from `TestData/`
  - `helpers.js` — Screenshot and status logger helpers
- `.env`, `.gitignore`, `cucumber.js`, `playwright.config.js`, `package.json`

## How to Run
1. Save Amazon login session once:
   ```powershell
   npm run save-auth
   ```
2. Run all tests:
   ```powershell
   npm test
   ```
3. Run only Data-Driven tests (JSON + Excel):
   ```powershell
   npm run test:datadriven
   ```
4. Run only Amazon Address tests:
   ```powershell
   npm run test:address
   ```
5. Run Amazon Echo and Alexa tests:
   ```powershell
   npm run test:alexa
   ```
6. Run Amazon Prime Video tests:
   ```powershell
   npm run test:prime-video
   ```
7. Run Amazon Music tests:
   ```powershell
   npm run test:amazon-music
   ```
8. Run all scenarios in Chromium, Firefox, and WebKit:
   ```powershell
   npm run test:cross-browser
   ```
9. Run all scenarios in one browser:
   ```powershell
   npm run test:cross-browser:chromium
   npm run test:cross-browser:firefox
   npm run test:cross-browser:webkit
   ```

Each test command generates unique Cucumber reports under `reports/` and an
Extent dashboard plus the Extent Spark report under `reports/extent-report/`.
Open the newest `ExtentReport-*.html` for the standalone dashboard, including
scenario descriptions, status totals, timings, failure details, and failed-test
screenshots. The `ExtentSpark-*.html` file is the native Cucumber Extent report.
