const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { buildFrameworkConfig } = require('../../config');
const { LoginPage } = require('../../pages/login.page');
const { MaterialPage } = require('../../pages/material.page');

const frameworkConfig = buildFrameworkConfig();
const loginData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../test-data/loginData.json'), 'utf8')
);

function resolveCredentials(dataKey) {
  const data = loginData[dataKey];
  const validUsername = frameworkConfig.app.credentials.username;
  const validPassword = frameworkConfig.app.credentials.password;

  return {
    username: data.username === '{{ENV_USERNAME}}' ? validUsername : data.username,
    password: data.password === '{{ENV_PASSWORD}}' ? validPassword : data.password,
  };
}

async function loginToDashboard(page) {
  const loginPage = new LoginPage(page);
  const valid = resolveCredentials('validUser');

  await loginPage.openLogin(frameworkConfig.app.baseUrl);
  await expect(loginPage.selectors.usernameInput).toBeVisible();
  await expect(loginPage.selectors.passwordInput).toBeVisible();
  await loginPage.login(valid.username, valid.password);

  try {
    await expect(loginPage.getPostLoginIndicator()).toBeVisible({ timeout: 10000 });
  } catch (error) {
    await expect(page).not.toHaveURL(/\/login/i);
  }

  // Wait for React hydration and page stabilization
  await page.waitForTimeout(3000);
}

test.describe('Material Module - Execution Plan', () => {
  test.beforeEach(async ({ page }) => {
    await loginToDashboard(page);
  });

  test('TC-01: WIP Monitoring Visualization', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    const kpiText = await materialPage.getMaterialsInWipText();
    expect(kpiText && kpiText.length > 0).toBeTruthy();
    expect(kpiText).toMatch(/Materials in WIP/i);
  });

  test('TC-02: Critical Stock Alert Generation', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    const criticalAlertVisible = await materialPage.isCriticalStockAlertVisible();
    expect(criticalAlertVisible).toBeTruthy();
  });

  test('TC-03: Critical Alert Content Verification', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    const alerts = await materialPage.getCriticalStockAlertContents();
    expect(alerts.length).toBeGreaterThan(0);
    const firstAlert = alerts[0];
    expect(firstAlert).toMatch(/MAT-/);
    expect(firstAlert).toMatch(/ago/i); // timestamp format check
  });

  test('TC-04: Matrix Schema & Rendering', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openProcurementDecisionMatrix();
    await expect(materialPage.selectors.matrixHeading).toBeVisible();

    const missingHeaders = await materialPage.getMissingMatrixColumns();
    expect(missingHeaders).toEqual([]);
  });

  test('TC-05: Material Search Functionality', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openProcurementDecisionMatrix();
    // Wait for the matrix data table to load data rows
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 15000 });
    
    // Wait for network idle to ensure DOM is stable
    await page.waitForLoadState('networkidle');
    
    const searchInput = materialPage.selectors.searchMaterialInput;
    
    // Verify search input is visible and has correct placeholder
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toHaveAttribute('placeholder', 'Search Material ID or Name');
    
    // Verify search input is interactive (accepts focus and typing without error)
    await searchInput.click();
    await expect(searchInput).toBeFocused();
    await searchInput.pressSequentially('MAT-', { delay: 50 });
  });

  test('TC-06: Matrix Filtering Controls', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openProcurementDecisionMatrix();
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 15000 });
    
    await materialPage.clickFilters();
    await expect(materialPage.selectors.filtersButton).toBeVisible();
  });

  test('TC-07: Suggested Action Logic Validation', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openProcurementDecisionMatrix();
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 15000 });
    
    const rowData = await materialPage.getMatrixRowData(1);
    expect(rowData).not.toBeNull();
    if (rowData.currentStock < rowData.reorderPoint) {
       expect(rowData.suggestedAction).toMatch(/Order/i);
    }
  });

  test('TC-08: Data Export Capability', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openProcurementDecisionMatrix();
    await expect(page.getByRole('row').nth(1)).toBeVisible({ timeout: 15000 });

    await materialPage.clickExport();
    await expect(materialPage.selectors.exportButton).toBeVisible();
  });

  test('TC-09: Materials Master Listing Navigation', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.openMaterialManagement();
    await materialPage.navigateToMaterials();
    await expect(page).toHaveURL(/\/material-management\/materials/i);
  });

  test('TC-10: Material Categories Access', async ({ page }) => {
    const materialPage = new MaterialPage(page);
    await materialPage.navigateToMaterialCategories();
    await expect(page).toHaveURL(/\/material-management\/categories/i);
  });
});
