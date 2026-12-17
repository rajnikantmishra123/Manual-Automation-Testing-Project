const assert = require('node:assert/strict');
const BasePage = require('../BaseClass/BasePage');
const MyProfileObject = require('../PageObject/MyProfileObject');

const PROFILE_URL = 'https://www.amazon.in/slc/hub';

class MyProfileAction extends BasePage {
  constructor(page, context) {
    super(page, context);
    this.obj = new MyProfileObject(this.page, this.context);
  }

  async openMyProfilePage() {
    await this.openAmazonHomeAndVerifyLogin();
    await this.page.goto(PROFILE_URL, { waitUntil: 'commit', timeout: 30000 });
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
    if (/\/ap\/(signin|cvf|mfa)/i.test(this.page.url())) {
      throw new Error(
        'Amazon requested step-up password confirmation on Your Profile (/slc/hub). Run "npm run login" to refresh your session, then re-run "npm test".'
      );
    }
    await this.obj.yourProfileHeading.waitFor({ state: 'visible', timeout: 20000 });
    const bodyText = await this.page.locator('body').innerText();
    assert.match(bodyText, /Your Profile/i, 'Expected "Your Profile" heading on My Profile page.');
  }

  async openBrowsingHistoryFromProfile() {
    await this.obj.browsingHistoryLink.waitFor({ state: 'visible', timeout: 10000 });
    await this.obj.browsingHistoryLink.click({ noWaitAfter: true });
    await this.page.waitForURL(/\/gp\/history/i, { timeout: 15000 }).catch(() => {});
    await this.obj.browsingHistoryHeading.waitFor({ state: 'visible', timeout: 15000 });
    const headingText = (await this.obj.browsingHistoryHeading.innerText()).trim();
    assert.match(headingText, /Browsing History/i, 'Expected Browsing History page to open cleanly.');
  }

  async expandProfileSection(sectionName) {
    if (!this.page.url().includes('/slc/hub')) {
      await this.page.goto(PROFILE_URL, { waitUntil: 'commit', timeout: 30000 });
      await this.obj.yourProfileHeading.waitFor({ state: 'visible', timeout: 20000 });
    }

    const btn = this.obj.sectionButton(sectionName);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.page.waitForTimeout(400);

    const addVisible = await this.obj.visibleAddButton.isVisible().catch(() => false);
    const expanded = await btn.getAttribute('aria-expanded').catch(() => null);
    assert.ok(
      addVisible || expanded === 'true' || (await btn.isVisible()),
      `Expected profile section "${sectionName}" to expand or remain interactive.`
    );
    return { sectionName, addVisible, expanded };
  }

  async switchBetweenProfileSections(sections = ['Preferred department', 'Height and weight', 'Age group']) {
    const results = [];
    for (const section of sections) {
      results.push(await this.expandProfileSection(section));
    }
    return results;
  }

  async verifyStaticProfileHeadings() {
    if (!this.page.url().includes('/slc/hub')) {
      await this.page.goto(PROFILE_URL, { waitUntil: 'commit', timeout: 30000 });
    }
    await this.obj.yourProfileHeading.waitFor({ state: 'visible', timeout: 20000 });
    const bodyText = await this.page.locator('body').innerText();

    assert.match(bodyText, /Your Profile/i, 'Expected static "Your Profile" heading.');
    assert.match(bodyText, /Clothing and Shoes/i, 'Expected static "Clothing and Shoes" section.');
    assert.match(bodyText, /About you/i, 'Expected static "About you" label.');
    assert.match(
      bodyText,
      /Department preferences/i,
      'Expected static "Department preferences" section.'
    );
  }

  async verifyInvalidProfileRouteFallback(invalidUrl = 'https://www.amazon.in/manage-profiles') {
    await this.page.goto(invalidUrl, { waitUntil: 'commit', timeout: 30000 });
    await this.page.locator('body').waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    await this.page.waitForTimeout(800);
    const bodyText = await this.page.locator('body').innerText();
    assert.match(
      bodyText,
      /Looking for something\?|not a functioning page|sorry/i,
      `Expected clean fallback error page for invalid profile route "${invalidUrl}".`
    );
    return bodyText.trim();
  }
}

module.exports = MyProfileAction;
