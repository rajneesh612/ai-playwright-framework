const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { buildFrameworkConfig } = require('../../config');
const { LoginPage } = require('../../pages/login.page');
const { MaterialPage } = require('../../pages/material.page');
const { createEngineWithMemoryReporterAndHealer } = require('../../core/engine');
const { PageObjectFactory } = require('../../ai/worker/page-object-factory');
const { Worker } = require('../../ai/worker/worker');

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

test.describe('Material Module - AI Framework Execution', () => {
  test.beforeEach(async ({ page }) => {
    await loginToDashboard(page);
  });

  test('Execute Material Management plan', async ({ page }) => {
    // Set up PageObjectFactory
    const pageObjectFactory = new PageObjectFactory({
      page,
      registry: {
        LoginPage: ({ page }) => new LoginPage(page),
        MaterialDashboard: ({ page }) => new MaterialPage(page),
        ProcurementDecisionMatrix: ({ page }) => new MaterialPage(page),
        MaterialOperations: ({ page }) => new MaterialPage(page),
        MaterialCategories: ({ page }) => new MaterialPage(page),
      },
    });

    // Create the framework Engine with memory, reporter and healer attached
    const worker = new Worker();
    const planPath = path.resolve(__dirname, '../../ai/plans/execution-plan.json');
    const { engine, dispose } = createEngineWithMemoryReporterAndHealer({
      page,
      pageObjectFactory,
      worker,
      planPath,
    });

    try {
      // Execute the execution plan using the framework orchestration
      const result = await engine.execute();

      // Assert that the run completed successfully and all steps passed
      expect(result.ok).toBe(true);
      expect(result.totals.failed).toBe(0);
      expect(result.totals.succeeded).toBe(result.totals.steps);
    } finally {
      // Clean up subscribers
      dispose();
    }
  });
});
