const { LoginPage } = require('../../pages/login.page');
const { MaterialPage } = require('../../pages/material.page');

class PageObjectFactory {
  constructor(options = {}) {
    this.page = options.page || null;
    this.registry = {
      LoginPage: ({ page }) => new LoginPage(page),
      MaterialDashboard: ({ page }) => new MaterialPage(page),
      ProcurementDecisionMatrix: ({ page }) => new MaterialPage(page),
      MaterialOperations: ({ page }) => new MaterialPage(page),
      MaterialCategories: ({ page }) => new MaterialPage(page),
      ...(options.registry || {}),
    };
  }

  setPage(page) {
    this.page = page;
  }

  register(pageName, builder) {
    this.registry[pageName] = builder;
  }

  resolve(pageName) {
    const builder = this.registry[pageName];
    if (!builder) {
      throw new Error(`No page object registered for page: ${pageName}`);
    }

    if (!this.page) {
      throw new Error(`PageObjectFactory requires a page instance to resolve ${pageName}.`);
    }

    return builder({ page: this.page });
  }
}

module.exports = {
  PageObjectFactory,
};
