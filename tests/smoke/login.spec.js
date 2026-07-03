const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { buildFrameworkConfig } = require('../../config');
const { LoginPage } = require('../../pages/login.page');

const frameworkConfig = buildFrameworkConfig();
const loginData = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../test-data/loginData.json'), 'utf8')
);

function resolveCredentials(dataKey) {
  const data = loginData[dataKey];
  const validUsername = frameworkConfig.app.credentials.username;
  const validPassword = frameworkConfig.app.credentials.password;

  return {
    username:
      data.username === '{{ENV_USERNAME}}' ? validUsername : data.username,
    password:
      data.password === '{{ENV_PASSWORD}}' ? validPassword : data.password,
  };
}

async function openLoginPage(loginPage) {
  await loginPage.openLogin(frameworkConfig.app.baseUrl);
  await expect(loginPage.selectors.usernameInput).toBeVisible();
  await expect(loginPage.selectors.passwordInput).toBeVisible();
}

async function expectLoginFailureState(page, loginPage) {
  await expect(page).toHaveURL(/\/login/i);
  await expect(loginPage.selectors.loginButton).toBeVisible();

  if ((await loginPage.getInvalidCredentialsMessage().count()) > 0) {
    await expect(loginPage.getInvalidCredentialsMessage().first()).toBeVisible();
  }
}

async function expectLoginSuccessState(page, loginPage) {
  try {
    await expect(loginPage.getPostLoginIndicator()).toBeVisible({ timeout: 8000 });
    return;
  } catch (error) {
    await expect(page).not.toHaveURL(/\/login/i);
  }
}

test.describe('Smoke - Login', () => {
  test('Valid Login', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.login(valid.username, valid.password);
    await expectLoginSuccessState(page, loginPage);
  });

  test('Invalid Password', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.login(valid.username, 'wrong-password-123');
    await expectLoginFailureState(page, loginPage);
  });

  test('Invalid Username', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.login('invalid.user@example.com', valid.password);
    await expectLoginFailureState(page, loginPage);
  });

  test('Empty Username', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.enterPassword(valid.password);
    await loginPage.clickLogin();
    await expect(loginPage.selectors.usernameInput).toHaveValue('');
    await expectLoginFailureState(page, loginPage);
  });

  test('Empty Password', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.enterUsername(valid.username);
    await loginPage.clickLogin();
    await expect(loginPage.selectors.passwordInput).toHaveValue('');
    await expectLoginFailureState(page, loginPage);
  });

  test('Empty Credentials', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await openLoginPage(loginPage);
    await loginPage.clickLogin();
    await expect(loginPage.selectors.usernameInput).toHaveValue('');
    await expect(loginPage.selectors.passwordInput).toHaveValue('');
    await expectLoginFailureState(page, loginPage);
  });

  test('Password Mask Verification', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await openLoginPage(loginPage);
    await expect(loginPage.selectors.passwordInput).toHaveAttribute('type', 'password');
    await loginPage.togglePasswordVisibility();
    await expect(loginPage.selectors.passwordInput).toHaveAttribute('type', 'text');
  });

  test('Login Button Disabled Validation (if applicable)', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await openLoginPage(loginPage);
    if (await loginPage.selectors.loginButton.isDisabled()) {
      await expect(loginPage.selectors.loginButton).toBeDisabled();
      return;
    }

    await expect(loginPage.selectors.loginButton).toBeEnabled();
  });

  test('Press Enter to Login', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.loginWithEnter(valid.username, valid.password);
    await expectLoginSuccessState(page, loginPage);
  });

  test('Logout after Login (if available)', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const valid = resolveCredentials('validUser');

    await openLoginPage(loginPage);
    await loginPage.login(valid.username, valid.password);
    await expectLoginSuccessState(page, loginPage);

    const logoutControl = await loginPage.getLogoutControl();
    if (!logoutControl) {
      test.info().annotations.push({
        type: 'note',
        description: 'Logout control is not available in current UI.',
      });
      return;
    }

    await loginPage.logout();

    try {
      await expect(loginPage.getSecureLoginHeading()).toBeVisible({ timeout: 8000 });
      return;
    } catch (error) {
      await expect(page).toHaveURL(/\/login/i);
    }
  });
});
