const { expect, test } = require('@playwright/test');
const { AmazonProductVariantsActions } = require('../pageaction/AmazonProductVariantsActions');

const T_SHIRT_ASIN = 'B0BYJYYXTV';
const RUNNING_SHOE_ASIN = 'B01N54ZM9W';
const T_SHIRT_SEARCH = 'men cotton t shirt';
const SIZE_COLOUR_FIXTURE = [
  { colour: 'OLIVE GREEN', size: 'XL', available: true },
  { colour: 'WHITE', size: 'XL', available: true },
  { colour: 'YELLOW', size: 'S', available: true },
  { colour: 'LIGHT BLUE', size: 'XL', available: false },
];

test.describe('Amazon Product Variant Test Suite', () => {
  let variants;

  test.beforeEach(async ({ page, context }) => {
    variants = new AmazonProductVariantsActions(page, context);
    await variants.openHomePage();
  });

  test('TS_02_TC_01 positive - selects an available shoe size', async () => {
    await variants.searchProduct('men running shoes');
    await variants.openProductByAsin(RUNNING_SHOE_ASIN);
    await variants.selectVariant('size', '9 UK');

    expect(await variants.getSelectedSize()).toBe('9 UK');
    await expect(variants.productPage.addToCartButton.first()).toBeVisible();
    await expect(variants.productPage.buyNowButton.first()).toBeVisible();
  });

  test('TS_02_TC_02 negative - prevents selection of an unavailable shoe size', async () => {
    const unavailableSize = await variants.findUnavailableSizeProduct('men running shoes');
    test.skip(
      !unavailableSize,
      'No unavailable size was present in the current Amazon search results; the inventory-dependent case cannot be exercised.'
    );

    await variants.assertUnavailableSizeCannotBeSelected(unavailableSize.option);
  });

  for (const colorIndex of [0, 1, 2]) {
    test(`TS_02_TC_03 parameterized - selects available colour variant ${colorIndex + 1}`, async () => {
      await variants.searchProduct(T_SHIRT_SEARCH);
      await variants.openProductByAsin(T_SHIRT_ASIN);
      const colours = await variants.getAvailableColours(3);
      expect(colours.length).toBe(3);

      const selectedColour = colours[colorIndex];
      await variants.selectVariant('colour', selectedColour);

      expect((await variants.getSelectedColour()).toLowerCase()).toBe(selectedColour.toLowerCase());
      expect((await variants.getSelectedColourImageAlt()).toLowerCase()).toBe(
        selectedColour.toLowerCase()
      );
      expect(await variants.getProductImageSource()).toBeTruthy();
    });
  }

  for (const record of SIZE_COLOUR_FIXTURE) {
    test(`TS_02_TC_04 data-driven - validates ${record.colour} / ${record.size}`, async () => {
      await variants.searchProduct(T_SHIRT_SEARCH);
      await variants.openProductByAsin(T_SHIRT_ASIN);

      const colourOption = await variants.findOption('colour', record.colour);
      expect(colourOption, `Colour "${record.colour}" should exist in the fixture product.`).not.toBeNull();

      if (!record.available) {
        await variants.assertUnavailableColourCannotBeSelected(colourOption.option);
        return;
      }

      await variants.selectVariant('colour', record.colour);
      await variants.selectVariant('size', record.size);
      expect((await variants.getSelectedColour()).toLowerCase()).toBe(record.colour.toLowerCase());
      expect(await variants.getSelectedSize()).toBe(record.size);
    });
  }

  test('TS_02_TC_05 BDD - refreshes variant information after switching colour', async () => {
    await variants.searchProduct(T_SHIRT_SEARCH);
    await variants.openProductByAsin(T_SHIRT_ASIN);

    const initialColour = await variants.getSelectedColour();
    const initialImage = await variants.getProductImageSource();
    const availableColours = await variants.getAvailableColours();
    const newColour = availableColours.find(
      (colour) => colour.toLowerCase() !== initialColour.toLowerCase()
    );
    test.skip(
      !newColour,
      'No different available colour is present for the BDD variant refresh case.'
    );

    await variants.selectVariant('colour', newColour);

    expect((await variants.getSelectedColour()).toLowerCase()).toBe(newColour.toLowerCase());
    expect((await variants.getSelectedColourImageAlt()).toLowerCase()).toBe(
      newColour.toLowerCase()
    );
    expect(await variants.getProductImageSource()).not.toBe(initialImage);
    expect((await variants.getSelectedColour()).toLowerCase()).not.toBe(
      initialColour.toLowerCase()
    );
  });
});
