const { test } = require('@playwright/test');
const { AmazonPayActions } = require('../pageaction/AmazonPayActions');

test.describe('Amazon Pay Test Suite', () => {
  let amazonPay;

  test.beforeEach(async ({ page }) => {
    amazonPay = new AmazonPayActions(page);
    await amazonPay.openAmazonHome();
    await amazonPay.goToAmazonPay();
  });

  test('tc_01_negative_amazon_pay - add money amount greater than 10000 shows validation error', async () => {
    await amazonPay.openAddMoney();
    await amazonPay.enterAddMoneyAmount('10001');
    await amazonPay.verifyAddMoneyError('please enter a valid amount');
  });

  test('tc_02_negative_amazon_pay - adding invalid gift card code shows error message', async () => {
    await amazonPay.openAddGiftCard();
    await amazonPay.enterGiftCardCode('xyszararseavrru');
    await amazonPay.submitGiftCard();
    await amazonPay.verifyGiftCardError('invalid Gift Card');
  });

  test('tc_03_positive_amazon_pay - flight search from Mumbai to New Delhi shows results', async () => {
    await amazonPay.openTravelMode('Flights');
    await amazonPay.enterTravelRoute('Flights', 'Mumbai', 'New Delhi');
    await amazonPay.searchTravel('Flights');
    await amazonPay.verifyTravelResults('Flights');
  });

  test('tc_04_positive_amazon_pay - bus search from Mumbai to New Delhi shows results', async () => {
    await amazonPay.openTravelMode('Bus');
    await amazonPay.enterTravelRoute('Bus', 'Mumbai', 'New Delhi');
    await amazonPay.searchTravel('Bus');
    await amazonPay.verifyTravelResults('Bus');
  });

  test('tc_05_positive_amazon_pay - train search from Mumbai to New Delhi shows results', async () => {
    await amazonPay.openTravelMode('Train');
    await amazonPay.enterTravelRoute('Train', 'Mumbai', 'New Delhi');
    await amazonPay.searchTravel('Train');
    await amazonPay.verifyTravelResults('Train');
  });
});
