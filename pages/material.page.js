const { BasePage } = require('./base.page');

class MaterialPage extends BasePage {
  constructor(page) {
    super(page);

    this.selectors = {
      sidebarMaterialManagement: page.getByRole('button', { name: 'Material Management' }),
      quickMaterialsLink: page.getByRole('link', { name: 'Materials' }),
      quickMaterialCategoriesLink: page.getByRole('link', { name: 'Material Categories' }),
      materialsInWipKpi: page.getByText(/materials in wip/i),
      criticalStockAlertText: page.getByText(/below reorder point/i),
      matrixHeading: page.getByRole('heading', { name: 'Procurement Decision Matrix' }),
      searchMaterialInput: page.getByRole('textbox', { name: 'Search Material ID or Name' }),
      filtersButton: page.getByRole('button', { name: 'Filters' }),
      exportButton: page.getByRole('button', { name: 'Export' }),
      createPoButton: page.getByRole('button', { name: 'Create PO' }),
      triggerSyncButton: page.getByRole('button', { name: 'Trigger Sync' }),
    };
  }

  async openMaterialManagement() {
    if ((await this.selectors.sidebarMaterialManagement.count()) > 0) {
      await this.click(this.selectors.sidebarMaterialManagement.first());
    }
  }

  async navigateToMaterials() {
    if ((await this.selectors.quickMaterialsLink.count()) > 0) {
      await this.click(this.selectors.quickMaterialsLink.first());
      return;
    }

    await this.page.goto('/material-management/materials');
  }

  async navigateToMaterialCategories() {
    if ((await this.selectors.quickMaterialCategoriesLink.count()) > 0) {
      await this.click(this.selectors.quickMaterialCategoriesLink.first());
      return;
    }

    await this.page.goto('/material-management/categories');
  }

  async getMaterialsInWipText() {
    return this.selectors.materialsInWipKpi.first().textContent();
  }

  async isCriticalStockAlertVisible() {
    return (await this.selectors.criticalStockAlertText.count()) > 0;
  }

  async openProcurementDecisionMatrix() {
    await this.selectors.matrixHeading.first().scrollIntoViewIfNeeded();
  }

  async getMissingMatrixColumns() {
    const expectedHeaders = [
      'Material ID',
      'Material Name',
      'Current Stock',
      'Reorder Point',
      'Lead Time',
      'Priority',
      'Suggested Action',
    ];

    const missing = [];
    for (const header of expectedHeaders) {
      const locator = this.page.getByRole('columnheader', { name: header });
      if ((await locator.count()) === 0) {
        missing.push(header);
      }
    }

    return missing;
  }

  async searchMaterial(query) {
    await this.fill(this.selectors.searchMaterialInput, query);
  }

  async clickFilters() {
    await this.click(this.selectors.filtersButton);
  }

  async clickExport() {
    await this.click(this.selectors.exportButton);
  }

  async triggerCreatePoIfVisible() {
    if ((await this.selectors.createPoButton.count()) === 0) {
      return false;
    }

    await this.click(this.selectors.createPoButton.first());
    return true;
  }

  async triggerSyncIfVisible() {
    if ((await this.selectors.triggerSyncButton.count()) === 0) {
      return false;
    }

    await this.click(this.selectors.triggerSyncButton.first());
    return true;
  }
  async getCriticalStockAlertContents() {
    const alerts = await this.selectors.criticalStockAlertText.locator('..').all();
    const contents = [];
    for (const alert of alerts) {
      contents.push(await alert.textContent());
    }
    return contents;
  }

  async getMatrixRowData(rowIndex = 1) {
    const row = this.page.getByRole('row').nth(rowIndex);
    const cells = await row.getByRole('cell').all();
    if (cells.length < 7) return null;
    return {
      materialId: (await cells[0].textContent()).trim(),
      materialName: (await cells[1].textContent()).trim(),
      currentStock: parseInt((await cells[2].textContent()).trim(), 10),
      reorderPoint: parseInt((await cells[3].textContent()).trim(), 10),
      leadTime: (await cells[4].textContent()).trim(),
      priority: (await cells[5].textContent()).trim(),
      suggestedAction: (await cells[6].textContent()).trim()
    };
  }
}

module.exports = {
  MaterialPage,
};
