# Amazon.in BDD Automation Framework (Playwright + Cucumber + JavaScript)

## Folder Structure

```text
Amazon/
├── data/                  # External JSON & Excel (.xlsx) test data files
├── docs/                  # Team member test case spreadsheets & documentation
│   ├── akshta/
│   ├── bushra/
│   ├── gayatri/
│   ├── rajnikant/
│   └── vrushali/
├── features/              # Cucumber Gherkin .feature files
├── hooks/                 # Single Cucumber hooks.js (Before/After + CustomWorld)
├── pages/                 # Page Object Model (BaseClass, PageObject, PageAction)
├── reports/               # Timestamped HTML/JSON reports, screenshots/, videos/
├── scripts/               # Auth session saver (save-auth.js)
├── stepDefinitions/       # Cucumber Given/When/Then step definitions
├── utils/                 # Dynamic dataReader, helpers, htmlReportFormatter
├── cucumber.js            # Main Cucumber configuration
├── package.json           # NPM scripts & dependencies
├── playwright.config.js   # Playwright defaults
└── runner.js              # Cross-browser matrix test runner
```

## Setup

1. Install dependencies:
   ```powershell
   npm install
   ```
2. Save signed-in Amazon.in session (creates `auth-state.json` locally):
   ```powershell
   npm run auth:save
   ```

## Running Tests

- Run all scenarios in headless Chromium:
  ```powershell
  npx cucumber-js --world-parameters '{\"headless\":true,\"browser\":\"chromium\"}'
  ```
- Run a specific scenario tag (e.g., `@TC_01` or `@TC_08`):
  ```powershell
  npx cucumber-js --tags "@TC_08" --world-parameters '{\"headless\":true,\"browser\":\"chromium\"}'
  ```
- Run cross-browser matrix (`chromium`, `firefox`, `webkit`):
  ```powershell
  npm test
  ```

## Reports & Artifacts

Every run automatically generates a separate timestamped report inside `reports/`:
- **HTML Dashboard**: `reports/test-execution-report-<YYYY-MM-DD_HH-MM-SS>.html`
- **Raw JSON**: `reports/json/test-execution-report-<YYYY-MM-DD_HH-MM-SS>.json`
- **Failure Screenshots**: `reports/screenshots/` (and embedded inside the HTML report)
- **Videos** (when enabled): `reports/videos/`
