const { expect } = require('@playwright/test');
const { AmazonProductVariantsActions } = require('../../tests/pageaction/AmazonProductVariantsActions');

class AmazonProductVariantPage {
  constructor(page, context) {
    this.actions = new AmazonProductVariantsActions(page, context);
    this.dataDrivenResult = null;
    this.colourSwitch = null;
  }

  async openHomePage() {
    await this.actions.openHomePage();
  }

  async searchAndOpenProduct(searchTerm, asin) {
    await this.actions.searchProduct(searchTerm);
    await this.actions.openProductByAsin(asin);
  }

  async selectVariant(kind, label) {
    await this.actions.selectVariant(kind, label);
  }

  async expectSelectedVariant(kind, expectedLabel) {
    const selectedLabel =
      kind === 'size'
        ? await this.actions.getSelectedSize()
        : await this.actions.getSelectedColour();
    expect(selectedLabel.toLowerCase()).toBe(expectedLabel.toLowerCase());
    if (kind === 'colour') {
      expect((await this.actions.getSelectedColourImageAlt()).toLowerCase()).toBe(
        expectedLabel.toLowerCase()
      );
      expect(await this.actions.getProductImageSource()).toBeTruthy();
    }
  }

  async selectAvailableColour(index) {
    const colours = await this.actions.getAvailableColours(3);
    expect(colours).toHaveLength(3);
    this.selectedAvailableColour = colours[index];
    await this.actions.selectVariant('colour', this.selectedAvailableColour);
  }

  async selectAvailableSize() {
    const sizes = await this.actions.getAvailableVariants('size');
    expect(sizes.length, 'At least one available size should be listed.').toBeGreaterThan(0);
    this.selectedAvailableSize = sizes[0];
    await this.actions.selectVariant('size', this.selectedAvailableSize);
  }

  async expectSelectedAvailableSize() {
    expect(this.selectedAvailableSize).toBeTruthy();
    await this.expectSelectedVariant('size', this.selectedAvailableSize);
  }

  async expectSelectedAvailableColour() {
    expect(this.selectedAvailableColour).toBeTruthy();
    await this.expectSelectedVariant('colour', this.selectedAvailableColour);
  }

  async expectPurchaseControls() {
    await expect(this.actions.productPage.addToCartButton.first()).toBeVisible();
    await expect(this.actions.productPage.buyNowButton.first()).toBeVisible();
  }

  async findUnavailableSize(searchTerm) {
    this.unavailableSize = await this.actions.findUnavailableSizeProduct(searchTerm);
    return this.unavailableSize !== null;
  }

  async assertUnavailableSize() {
    if (!this.unavailableSize) {
      return 'pending';
    }

    await this.actions.assertUnavailableSizeCannotBeSelected(this.unavailableSize.option);
  }

  async validateDataDrivenVariant(colour, size, expectedAvailability) {
    const available = expectedAvailability.toLowerCase() === 'available';
    if (!available && expectedAvailability.toLowerCase() !== 'unavailable') {
      throw new Error(`Unsupported expected availability: ${expectedAvailability}`);
    }

    const colourOption = await this.actions.findOption('colour', colour);
    expect(colourOption, `Colour "${colour}" should exist in the fixture product.`).not.toBeNull();

    if (available) {
      await this.actions.selectVariant('colour', colour);
      await this.actions.selectVariant('size', size);
      this.dataDrivenResult = { colour, size, available: true };
      return;
    }

    await this.actions.assertUnavailableColourCannotBeSelected(colourOption.option);
    this.dataDrivenResult = { colour, size, available: false };
  }

  async expectDataDrivenVariant() {
    expect(this.dataDrivenResult).not.toBeNull();
    if (this.dataDrivenResult.available) {
      await this.expectSelectedVariant('colour', this.dataDrivenResult.colour);
      await this.expectSelectedVariant('size', this.dataDrivenResult.size);
      return;
    }

    const option = await this.actions.findOption('colour', this.dataDrivenResult.colour);
    expect(option.info.unavailable).toBe(true);
  }

  async switchToColour(colour) {
    const beforeColour = await this.actions.getSelectedColour();
    const beforeImage = await this.actions.getProductImageSource();
    await this.actions.selectVariant('colour', colour);
    this.colourSwitch = {
      beforeColour,
      beforeImage,
      afterColour: await this.actions.getSelectedColour(),
      afterImage: await this.actions.getProductImageSource(),
      selectedImageAlt: await this.actions.getSelectedColourImageAlt(),
    };
  }

  async expectColourSwitch() {
    expect(this.colourSwitch).not.toBeNull();
    expect(this.colourSwitch.afterColour.toLowerCase()).toBe('white');
    expect(this.colourSwitch.afterColour.toLowerCase()).not.toBe(
      this.colourSwitch.beforeColour.toLowerCase()
    );
    expect(this.colourSwitch.selectedImageAlt.toLowerCase()).toBe('white');
    expect(this.colourSwitch.afterImage).not.toBe(this.colourSwitch.beforeImage);
  }
}

module.exports = { AmazonProductVariantPage };
