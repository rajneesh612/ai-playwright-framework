const { expect } = require('@playwright/test');
const { BasePage } = require('./base.page');

class UsersPage extends BasePage {
  constructor(page) {
    super(page);

    this.selectors = {
      dataManagementButton: page.getByRole('button', { name: 'Data Management' }),
      usersAndPermissionsButton: page.getByRole('button', { name: 'Users & Permissions' }),
      usersNavLink: page.getByRole('link', { name: 'Users Management' }),
      heading: page.getByRole('heading', { name: 'User Management' }),
      addUserButton: page.getByRole('button', { name: 'Add User' }),
      searchInput: page.getByPlaceholder('Search users by name or email'),

      // The Add User and Edit User panels share the same tabbed layout
      // (Basic Details / Department Link / Security), so a single dialog
      // locator scoped by the tab strip works for both flows.
      userDialog: page.getByRole('dialog').filter({ has: page.getByRole('button', { name: 'Basic Details' }) }),

      // TODO: Add selectors
    };

    this.selectors.firstNameInput = this.selectors.userDialog.locator('input[name="firstName"]');
    this.selectors.lastNameInput = this.selectors.userDialog.locator('input[name="lastName"]');
    this.selectors.emailInput = this.selectors.userDialog.locator('input[name="email"]');
    this.selectors.passwordInput = this.selectors.userDialog.locator('input[name="password"]');
    this.selectors.confirmPasswordInput = this.selectors.userDialog.locator('input[name="confirmPassword"]');
    this.selectors.addUserSubmitButton = this.selectors.userDialog.getByRole('button', { name: 'Add User', exact: true });
    this.selectors.securityTabButton = this.selectors.userDialog.getByRole('button', { name: 'Security' });
    this.selectors.assignAdditionalRoleButton = this.selectors.userDialog.getByRole('button', { name: 'Assign Additional Role' });
    this.selectors.roleSearchTrigger = this.selectors.userDialog.getByText('Search and select roles...');
    this.selectors.roleSearchInput = this.selectors.userDialog.getByPlaceholder('Search roles by name...');
    this.selectors.assignedRolesLabel = this.selectors.userDialog.getByText('Assigned Roles', { exact: false }).first();
    this.selectors.assignRolesSubmitButton = this.selectors.userDialog.getByRole('button', { name: /assign roles/i });
  }

  getMessage(text) {
    return this.page.getByText(text);
  }

  getUserRowLocator(email) {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByText(email, { exact: true }) })
      .first();
  }

  // ===========================
  // Navigation
  // ===========================

  async openUserManagement() {
    if (!(await this.selectors.usersNavLink.isVisible().catch(() => false))) {
      await this.selectors.dataManagementButton.click();
      await this.selectors.usersAndPermissionsButton.click();
    }

    await this.selectors.usersNavLink.scrollIntoViewIfNeeded();
    await Promise.all([
      this.page.waitForURL(/\/data-management\/users\/management$/),
      this.selectors.usersNavLink.click(),
    ]);
  }

  async assertLoaded() {
    await expect(this.page).toHaveURL(/\/data-management\/users\/management$/);
    await expect(this.selectors.heading).toBeVisible();
    await expect(this.selectors.addUserButton).toBeVisible();
  }

  // ===========================
  // Search
  // ===========================

  async searchUser(searchText) {
    await expect(this.selectors.searchInput).toBeVisible();
    await this.selectors.searchInput.fill(searchText);
  }

  async clearSearch() {
    // TODO
  }

  // ===========================
  // Add User
  // ===========================

  async openAddUserDialog() {
    await this.selectors.addUserButton.click();
    await expect(this.selectors.userDialog).toBeVisible({ timeout: 15000 });
  }

  async fillFirstName(firstName) {
    await this.selectors.firstNameInput.fill(firstName);
  }

  async fillLastName(lastName) {
    await this.selectors.lastNameInput.fill(lastName);
  }

  async fillEmail(email) {
    await this.selectors.emailInput.fill(email);
  }

  async fillEmployeeId(employeeId) {
    // TODO
  }

  async selectDepartment(departmentName) {
    // TODO
  }

  async selectRole(roleName) {
    // TODO
  }

  async enableMFA() {
    // TODO
  }

  async disableMFA() {
    // TODO
  }

  async saveUser() {
    // TODO
  }

  async cancelUserCreation() {
    // TODO
  }

  async fillPassword(password) {
    await this.selectors.passwordInput.fill(password);
  }

  async fillConfirmPassword(confirmPassword) {
    await this.selectors.confirmPasswordInput.fill(confirmPassword);
  }

  async submitAddUser() {
    const createResponsePromise = this.page.waitForResponse((response) => {
      try {
        const url = new URL(response.url());
        return response.request().method() === 'POST' && /\/api\/v1\/users$/.test(url.pathname);
      } catch (error) {
        return false;
      }
    });

    await this.selectors.addUserSubmitButton.click();
    return createResponsePromise;
  }

  async closeAddUserDialog() {
    await this.closeActiveDialog();
    await expect(this.selectors.userDialog).toBeHidden();
  }

  async createUser(user) {
    await this.openAddUserDialog();

    await this.fillFirstName(user.firstName);
    await this.fillLastName(user.lastName);
    await this.fillEmail(user.email);
    await this.fillPassword(user.password);
    await this.fillConfirmPassword(user.password);

    const createResponse = await this.submitAddUser();
    if (!createResponse.ok()) {
      throw new Error(`Create user request failed with status ${createResponse.status()}.`);
    }

    await expect(this.getMessage(/user created successfully/i)).toBeVisible({ timeout: 15000 });
    await this.closeAddUserDialog();
  }

  // ===========================
  // View User
  // ===========================

  getViewUserButton(email) {
    return this.getUserRowLocator(email)
      .locator('button')
      .filter({ has: this.page.locator('svg.lucide-eye') })
      .first();
  }

  getUserDetailsDialog() {
    return this.page
      .getByRole('dialog', { name: 'User Details' })
      .filter({ has: this.page.getByRole('button', { name: 'Edit User Details' }) });
  }

  async openUserDetails(email) {
    await this.searchUser(email);
    await this.getViewUserButton(email).click();
    await expect(this.getUserDetailsDialog()).toBeVisible({ timeout: 15000 });
  }

  async closeUserDetails() {
    await this.closeActiveDialog();
    await expect(this.getUserDetailsDialog()).toBeHidden();
  }

  // ===========================
  // Edit User
  // ===========================

  getEditUserButton(email) {
    return this.getUserRowLocator(email)
      .locator('button')
      .filter({ has: this.page.locator('svg.lucide-pen') })
      .first();
  }

  async openEditUser(email) {
    await this.searchUser(email);
    await this.getEditUserButton(email).click();
    await expect(this.selectors.userDialog).toBeVisible({ timeout: 15000 });
  }

  async updateFirstName(firstName) {
    // TODO
  }

  async updateLastName(lastName) {
    // TODO
  }

  async updateDepartment(departmentName) {
    // TODO
  }

  async updateRole(roleName) {
    // TODO
  }

  async setUserStatus(statusName) {
    await this.selectors.userDialog.getByRole('button', { name: statusName }).click();
  }

  async saveEditedUser() {
    await this.selectors.userDialog.getByRole('button', { name: 'Save Changes' }).click();
    await expect(this.selectors.userDialog).toBeHidden({ timeout: 15000 });
  }

  // ===========================
  // Role Assignment
  // ===========================

  async openSecurityTab() {
    await this.selectors.securityTabButton.click();
    await expect(this.selectors.assignAdditionalRoleButton).toBeVisible();
  }

  async selectRoleToAssign(roleName) {
    await this.selectors.assignAdditionalRoleButton.click();
    await this.selectors.roleSearchTrigger.click();
    await this.selectors.roleSearchInput.fill(roleName);
    await this.selectors.userDialog.getByText(roleName, { exact: true }).click();

    // Close the role dropdown by clicking a neutral area before submitting.
    await this.selectors.assignedRolesLabel.click();
  }

  async confirmAssignRoles() {
    await this.selectors.assignRolesSubmitButton.click();
    await expect(this.getMessage(/roles? assigned successfully/i)).toBeVisible({ timeout: 15000 });
  }

  async assignRoleToUser(email, roleName) {
    await this.openEditUser(email);
    await this.openSecurityTab();
    await this.selectRoleToAssign(roleName);
    await this.confirmAssignRoles();
    await this.closeActiveDialog();
  }

  // ===========================
  // Delete User
  // ===========================

  getDeleteUserButton(email) {
    return this.getUserRowLocator(email)
      .locator('button')
      .filter({ has: this.page.locator('svg.lucide-trash-2') })
      .first();
  }

  getDeleteConfirmationButton() {
    return this.page.getByRole('button', { name: /yes, delete/i });
  }

  async openDeleteUserDialog(email) {
    await this.searchUser(email);
    await this.getDeleteUserButton(email).click();
    const confirmButton = this.getDeleteConfirmationButton();
    await expect(confirmButton).toBeVisible();
    return confirmButton;
  }

  async confirmDeleteUser() {
    await this.getDeleteConfirmationButton().click();
  }

  async deleteUser(email) {
    await this.openDeleteUserDialog(email);
    await this.confirmDeleteUser();
  }

  // ===========================
  // Restore User
  // ===========================

  async openDeletedHistory() {
    // TODO
  }

  async searchDeletedUser(email) {
    // TODO
  }

  async restoreDeletedUser(email) {
    // TODO
  }

  // ===========================
  // Verification Helpers
  // ===========================

  getUserRow(email) {
    return this.getUserRowLocator(email);
  }

  async verifyUserExists(email) {
    // TODO
  }

  async verifyUserNotExists(email) {
    // TODO
  }

  async verifyRoleAssigned(roleName) {
    // TODO
  }

  async verifyDepartmentAssigned(departmentName) {
    // TODO
  }
}

module.exports = {
  UsersPage,
};
