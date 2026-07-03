class BasePage {
  constructor(page) {
    this.page = page;
  }

  resolveLocator(target) {
    if (typeof target === 'string') {
      return this.page.locator(target);
    }

    return target;
  }

  async goto(urlPath = '') {
    await this.page.goto(urlPath);
  }

  async click(locatorOrSelector) {
    const locator = this.resolveLocator(locatorOrSelector);
    try {
      await locator.click({ timeout: 8000 });
    } catch (error) {
      await locator.click({ force: true, timeout: 8000 });
    }
  }

  async fill(locatorOrSelector, value) {
    const locator = this.resolveLocator(locatorOrSelector);
    await locator.click();
    await locator.fill(value);
    
    // Wait for a short moment to let React/Next.js hydration or re-renders kick in
    await this.page.waitForTimeout(500);

    // Check for hydration resets: if the input is cleared or differs, re-type it sequentially
    let currentValue = await locator.inputValue();
    if (currentValue !== value) {
      await locator.fill('');
      await locator.pressSequentially(value, { delay: 50 });
      await this.page.waitForTimeout(500);
      currentValue = await locator.inputValue();
      if (currentValue !== value) {
        await locator.fill(value); // Force fill again as a last resort
      }
    }
  }

  async getText(locatorOrSelector) {
    const locator = this.resolveLocator(locatorOrSelector);
    return locator.textContent();
  }

  locator(locatorOrSelector) {
    return this.resolveLocator(locatorOrSelector);
  }

  async closeActiveDialog() {
    await this.page.keyboard.press('Escape');
  }
}

module.exports = {
  BasePage,
};
