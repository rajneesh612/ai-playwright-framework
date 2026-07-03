const { expect } = require('@playwright/test');
const { BasePage } = require('./base.page');

class AuditPage extends BasePage {
  constructor(page) {
    super(page);

    this.selectors = {
      dataManagementButton: page.getByRole('button', { name: 'Data Management' }),
      auditTrailsGroupButton: page.getByRole('button', { name: 'Audit Trails' }),
      auditTrailsNavLink: page.getByRole('link', { name: 'Audit Trails' }),
      heading: page.getByRole('heading', { name: 'Audit Trail', exact: true }),
      searchInput: page.getByPlaceholder('Search by user, entity, description'),
      tableRows: page.getByRole('row'),
    };
  }

  async openAuditTrails() {
    if (!(await this.selectors.auditTrailsNavLink.isVisible().catch(() => false))) {
      await this.selectors.dataManagementButton.click();
      await this.selectors.auditTrailsGroupButton.click();
    }

    await this.selectors.auditTrailsNavLink.scrollIntoViewIfNeeded();
    await Promise.all([
      this.page.waitForURL(/\/data-management\/audit-trail$/),
      this.selectors.auditTrailsNavLink.click(),
    ]);
  }

  async assertLoaded() {
    await expect(this.page).toHaveURL(/\/data-management\/audit-trail$/);
    await expect(this.selectors.heading).toBeVisible();
  }

  getRecordRow(index = 0) {
    // Row 0 in the table is the header, so data rows start at index 1.
    return this.selectors.tableRows.nth(index + 1);
  }

  getViewRecordButton(index = 0) {
    return this.getRecordRow(index).locator('button').last();
  }

  async openFirstRecord() {
    await this.getViewRecordButton(0).click();
  }
}

module.exports = {
  AuditPage,
};
