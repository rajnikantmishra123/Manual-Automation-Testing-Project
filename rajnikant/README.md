# Amazon Address Management - BDD Automation

## Folder Structure (Matching Team Standard)
- `BDD/`
  - `features/amazon-address.feature` — Gherkin test cases (`AMZ_ADDR_TC01` to `AMZ_ADDR_TC07`)
  - `Hooks/hooks.js` — Browser setup/teardown + loads `auth-state.json`
  - `StepDefinitions/amazonAddress.steps.js` — Step definitions
- `reports/` — Cucumber HTML & JSON reports
- `screenshots/` — Failure screenshots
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
