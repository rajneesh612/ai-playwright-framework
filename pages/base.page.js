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
    await locator.click();
  }

  async fill(locatorOrSelector, value) {
    const locator = this.resolveLocator(locatorOrSelector);
    await locator.fill(value);
  }

  async getText(locatorOrSelector) {
    const locator = this.resolveLocator(locatorOrSelector);
    return locator.textContent();
  }

  locator(locatorOrSelector) {
    return this.resolveLocator(locatorOrSelector);
  }
}

module.exports = {
  BasePage,
};
