const { test, expect } = require('@playwright/test');
const { buildFrameworkConfig } = require('../../config');
const { LoginPage } = require('../../pages/login.page');

const frameworkConfig = buildFrameworkConfig();

test.describe('Smoke - Login', () => {
  test('user can login with configured credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await test.step('Open application login entry point', async () => {
      await loginPage.openLogin(frameworkConfig.app.baseUrl);
    });

    await test.step('Authenticate with env credentials', async () => {
      await loginPage.login(
        frameworkConfig.app.credentials.username,
        frameworkConfig.app.credentials.password
      );
    });

    await test.step('Verify successful login with meaningful UI indicator', async () => {
      await expect(loginPage.getPostLoginIndicator()).toBeVisible();
    });
  });
});
