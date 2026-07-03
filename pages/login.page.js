const { BasePage } = require('./base.page');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);

    // TODO: Replace these placeholder selectors with your application's real selectors.
    this.selectors = {
      usernameInput: page.getByPlaceholder('Enter your username'),
      passwordInput: page.getByPlaceholder('Enter your password'),
      loginButton: page.getByRole('button', { name: 'Sign In' }),
      showPasswordButton: page.getByRole('button', { name: 'Show password' }),
      invalidCredentialsMessage: page.getByText(/invalid email or password/i),
      secureLoginHeading: page.getByRole('heading', { name: 'Secure Login' }),
      logoutButton: page.getByRole('button', { name: /logout|sign out/i }),
      logoutLink: page.getByRole('link', { name: /logout|sign out/i }),
      confirmLogoutDialog: page.getByRole('dialog', { name: 'Confirm Logout' }),
      postLoginIndicator: page.getByRole('heading', { name: /dashboard/i }),
      unauthorizedHeading: page.getByText('Unauthorized', { exact: true }),
      unauthorizedMessage: page.getByText(/you do not have permission to view/i),
    };
  }

  async openLogin(urlPath = '/') {
    await this.goto(urlPath);
  }

  async enterUsername(username) {
    await this.fill(this.selectors.usernameInput, username);
  }

  async enterPassword(password) {
    await this.fill(this.selectors.passwordInput, password);
  }

  async clickLogin() {
    await this.click(this.selectors.loginButton);
  }

  async login(username, password) {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }

  async loginWithEnter(username, password) {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.selectors.passwordInput.press('Enter');
  }

  async togglePasswordVisibility() {
    await this.click(this.selectors.showPasswordButton);
  }

  async getPasswordInputType() {
    return this.selectors.passwordInput.getAttribute('type');
  }

  async getLogoutControl() {
    if ((await this.selectors.logoutButton.count()) > 0) {
      return this.selectors.logoutButton;
    }

    if ((await this.selectors.logoutLink.count()) > 0) {
      return this.selectors.logoutLink;
    }

    return null;
  }

  getInvalidCredentialsMessage() {
    return this.selectors.invalidCredentialsMessage;
  }

  getSecureLoginHeading() {
    return this.selectors.secureLoginHeading;
  }

  getPostLoginIndicator() {
    return this.selectors.postLoginIndicator;
  }

  getUnauthorizedHeading() {
    return this.selectors.unauthorizedHeading;
  }

  getUnauthorizedMessage() {
    return this.selectors.unauthorizedMessage;
  }

  async logout() {
    const logoutControl = await this.getLogoutControl();
    if (!logoutControl) {
      throw new Error('Logout control is not available in current UI.');
    }

    await logoutControl.click();

    const confirmLogoutButton = this.selectors.confirmLogoutDialog.getByRole('button', {
      name: 'Logout',
      exact: true,
    });
    if ((await confirmLogoutButton.count()) > 0) {
      await confirmLogoutButton.click();
    }
  }
}

module.exports = {
  LoginPage,
};
