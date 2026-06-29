const { BasePage } = require('./base.page');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);

    // TODO: Replace these placeholder selectors with your application's real selectors.
    this.selectors = {
      usernameInput: page.getByPlaceholder('Enter your username'),
      passwordInput: page.getByPlaceholder('Enter your password'),
      loginButton: page.getByRole('button', { name: 'Sign In' }),
      postLoginIndicator: page.getByRole('heading', { name: /dashboard/i }),
    };
  }

  async openLogin(urlPath = '/') {
    await this.goto(urlPath);
  }

  async login(username, password) {
    await this.fill(this.selectors.usernameInput, username);
    await this.fill(this.selectors.passwordInput, password);
    await this.click(this.selectors.loginButton);
  }

  getPostLoginIndicator() {
    return this.selectors.postLoginIndicator;
  }
}

module.exports = {
  LoginPage,
};
