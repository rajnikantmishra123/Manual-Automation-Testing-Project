const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');
const MyProfileAction = require('../pages/gayatri/PageAction/MyProfileAction');
const {
  readRowsFromExcelSheet,
  readDataFromJson
} = require('../utils/gayatriTestDataReader');

function getProfileAction(world) {
  if (!world.profileAction || world.profileAction.page !== world.session.page) {
    world.profileAction = new MyProfileAction(world.session.page, world.session.context);
  }
  return world.profileAction;
}

When('the user opens the My Profile page on Amazon', async function () {
  await getProfileAction(this).openMyProfilePage();
});

When('opens View or edit your browsing history from My Profile', async function () {
  await getProfileAction(this).openBrowsingHistoryFromProfile();
});

Then('the My Profile and Browsing History pages should open cleanly', async function () {
  assert.match(
    this.session.page.url(),
    /\/gp\/history/i,
    `Expected Browsing History URL, got ${this.session.page.url()}`
  );
});

When(
  'the user switches between {string}, {string}, and {string} sections on My Profile',
  async function (secOne, secTwo, secThree) {
    this.dynamicProfileResults = await getProfileAction(this).switchBetweenProfileSections([
      secOne,
      secTwo,
      secThree
    ]);
  }
);

Then('the profile preference details should expand dynamically', async function () {
  assert.ok(
    this.dynamicProfileResults && this.dynamicProfileResults.length === 3,
    'Expected 3 profile sections to expand dynamically.'
  );
});

Then(
  'the static {string}, {string}, and {string} headings should display properly',
  async function (_h1, _h2, _h3) {
    await getProfileAction(this).verifyStaticProfileHeadings();
  }
);

When(
  'the user verifies profile sections from Excel sheet(s) {string} in {string}',
  async function (sheetNames, excelFilePath) {
    this.dataDrivenProfileResults = this.dataDrivenProfileResults || [];
    const rows = await readRowsFromExcelSheet(excelFilePath, sheetNames);
    assert.ok(rows.length > 0, `Expected rows in Excel sheet(s) "${sheetNames}".`);
    for (const row of rows) {
      const res = await getProfileAction(this).expandProfileSection(row.sectionName);
      this.dataDrivenProfileResults.push({ ...res, source: 'excel' });
    }
  }
);

When('verifies profile sections from JSON file {string}', async function (jsonFilePath) {
  this.dataDrivenProfileResults = this.dataDrivenProfileResults || [];
  const jsonData = readDataFromJson(jsonFilePath);
  const sections = jsonData.scenario2?.profileSections || [];
  assert.ok(sections.length > 0, 'Expected scenario2.profileSections in JSON test data.');
  for (const item of sections) {
    const res = await getProfileAction(this).expandProfileSection(item.sectionName);
    this.dataDrivenProfileResults.push({ ...res, source: 'json' });
  }
});

Then('all data-driven profile sections should expand cleanly', async function () {
  assert.ok(
    this.dataDrivenProfileResults && this.dataDrivenProfileResults.length >= 2,
    'Expected profile sections from Excel and JSON.'
  );
  assert.equal(this.dataDrivenProfileResults.some((r) => r.source === 'excel'), true);
  assert.equal(this.dataDrivenProfileResults.some((r) => r.source === 'json'), true);
});

When('the user navigates to an unsupported profile route {string}', async function (invalidUrl) {
  this.profileFallbackText = await getProfileAction(this).verifyInvalidProfileRouteFallback(invalidUrl);
});

Then('a clean {string} fallback message should display', async function (expectedPhrase) {
  assert.ok(
    this.profileFallbackText &&
      this.profileFallbackText.toLowerCase().includes(expectedPhrase.toLowerCase()),
    `Expected "${expectedPhrase}" fallback message.`
  );
});
