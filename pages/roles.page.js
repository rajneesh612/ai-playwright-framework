  const { expect } = require('@playwright/test');
  const { BasePage } = require('./base.page');

  class RolesPage extends BasePage {
    constructor(page) {
      super(page);

      this.selectors = {
        dataManagementButton: page.getByRole('button', { name: 'Data Management' }),
        usersAndPermissionsButton: page.getByRole('button', { name: 'Users & Permissions' }),
        rolesNavLink: page.getByRole('link', { name: 'Roles' }),
        heading: page.getByRole('heading', { name: 'Roles And Permissions Management' }),
        searchInput: page.getByRole('textbox', { name: 'Search roles by name' }),
        addRoleButton: page.getByRole('button', { name: 'Add Role' }),
        deletedHistoryButton: page.getByRole('button', { name: 'Deleted History' }),
        roleNameSortButton: page.getByRole('button', { name: 'Role Name' }),
        statusSortButton: page.getByRole('button', { name: 'Status' }),
        usersSortButton: page.getByRole('button', { name: 'Users' }),
        rowsPerPageCombobox: page.getByRole('combobox'),
        rolesTable: page.getByRole('table'),
        tableRows: page.getByRole('row'),
        totalRolesText: page.getByText('Total Roles'),
        totalUsersText: page.getByText('Total Users'),
        modulesText: page.getByText('Modules'),
        permissionCountText: page.getByText('Permission Count'),
        addRoleDialog: page.getByRole('dialog', { name: 'Add New Role' }),
        addRoleNameInput: page.getByRole('textbox', { name: 'Admin Role' }),
        addRoleSubmitButton: page.getByRole('button', { name: 'Add Role', exact: true }),
        addRoleCancelButton: page.getByRole('button', { name: 'Cancel' }),
        editRoleDialog: page.getByRole('dialog', { name: 'Edit Role Permissions' }),
        roleDetailsDialog: page.getByRole('dialog', { name: 'Role Details' }),
        deletedHistorySearchInput: page.getByRole('textbox', {
          name: 'Search deleted roles by name...',
        }),
        backButton: page.getByRole('button', { name: 'Back' }),
        closeDialogBtn: page.locator('svg[class*="lucide-x"]'),
        permissionCheckboxes: page.locator("//input[@type='checkbox']"),
      };
    }

    static buildRoleName(prefix) {
      return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    }

    static escapeRegExp(value) {
      return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    getMessage(text) {
      return this.page.getByText(text);
    }

    getAddRoleDescriptionEditor() {
      return this.selectors.addRoleDialog.locator('[contenteditable="true"]').first();
    }

    getRoleRowLocator(roleName) {
      return this.page
        .getByRole('row')
        .filter({
          has: this.page.getByText(roleName, { exact: true })
        })
        .first();
    }

    async openFromDashboard() {
      await this.selectors.dataManagementButton.click();
      await this.selectors.usersAndPermissionsButton.click();
      await this.selectors.rolesNavLink.scrollIntoViewIfNeeded();
      await Promise.all([
        this.page.waitForURL(/\/data-management\/users\/roles$/),
        this.selectors.rolesNavLink.click(),
      ]);
    }

    async assertPageLoaded() {
      await expect(this.page).toHaveURL(/\/data-management\/users\/roles$/);
      await expect(this.selectors.heading).toBeVisible();
    }

    async assertLoaded() {
      await this.assertPageLoaded();
      await expect(this.selectors.addRoleButton).toBeVisible();
    }

    getTableRows() {
      return this.selectors.tableRows;
    }

    getNoResultsMessage() {
      return this.page.getByText(/no records found|no roles found|no matching roles|no results found/i).first();
    }

    async searchRole(roleName) {
      const rolesUrl = new URL('/data-management/users/roles', this.page.url()).toString();

      if (/\/data-management\/users\/roles(?:$|\?)/i.test(this.page.url())) {
        await this.page.reload({ waitUntil: 'domcontentloaded' });
      } else {
        await this.page.goto(rolesUrl, { waitUntil: 'domcontentloaded' });
      }

      await this.assertPageLoaded();
      await expect(this.selectors.searchInput).toBeVisible();
      await this.selectors.searchInput.click();
      await this.selectors.searchInput.fill(roleName);
      await this.selectors.searchInput.press('Enter');
      await expect(this.selectors.searchInput).toHaveValue(roleName);
    }

    async filterRolesByName(roleName) {
      await expect(this.selectors.searchInput).toBeVisible();
      await this.selectors.searchInput.fill(roleName);
      await this.selectors.searchInput.press('Enter');
      await expect(this.selectors.searchInput).toHaveValue(roleName);
    }

    async clearRoleSearch() {
      await this.selectors.searchInput.click();
      await this.selectors.searchInput.press('Control+a');
      await this.selectors.searchInput.press('Backspace');
      await this.selectors.searchInput.press('Enter');
    }

    async openAddRoleDialog() {
      await this.selectors.addRoleButton.click();
      await expect(this.selectors.addRoleDialog).toBeVisible({ timeout: 15000 });
    }

    async fillAddRoleName(roleName) {
      await this.selectors.addRoleNameInput.fill(roleName);
    }

    async fillAddRoleDescription(descriptionText) {
      const descriptionEditor = this.getAddRoleDescriptionEditor();
      await expect(descriptionEditor).toBeVisible();
      await descriptionEditor.click();
      await this.page.keyboard.press('Control+a');
      await this.page.keyboard.type(descriptionText);
    }

    async fillAddRoleForm(roleName, descriptionText) {
      await this.fillAddRoleName(roleName);
      await this.fillAddRoleDescription(descriptionText);
    }

    async submitAddRole() {
      await this.selectors.addRoleDialog.getByRole('button', {
        name: 'Add Role',
        exact: true,
      }).click();
    }

    async submitAddRoleAndWaitForCreate() {
      const createResponsePromise = this.page.waitForResponse((response) => {
        try {
          const url = new URL(response.url());
          return response.request().method() === 'POST' && url.pathname === '/api/v1/roles';
        } catch (error) {
          return false;
        }
      });

      await this.submitAddRole();
      return await createResponsePromise;
    }

    async cancelAddRole() {
      await this.selectors.addRoleCancelButton.click();
    }

    getAddRoleCloseButton() {
      return this.selectors.addRoleDialog
        .locator('button')
        .filter({ has: this.selectors.addRoleDialog.locator('svg.lucide-x') })
        .first();
    }

    async waitForAddRoleDialogToClose(options = {}) {
      await expect(this.selectors.addRoleDialog).toBeHidden(options);
    }

    async closeAddRoleDialog() {
    const closeButton = this.getAddRoleCloseButton();

    if (await closeButton.count() > 0) {
        await closeButton.click();
        await this.waitForAddRoleDialogToClose();
    }
}

    async ensureAddRoleDialogClosed() {
      if (await this.selectors.addRoleDialog.isVisible().catch(() => false)) {
        await this.closeAddRoleDialog();
        return;
      }

      await this.waitForAddRoleDialogToClose();
    }

    getAddRoleValidationMessage(text) {
      return this.selectors.addRoleDialog.getByText(text);
    }

    async createRole(roleName, descriptionText = 'Auto-generated role for QA regression.') {
      await this.openAddRoleDialog();
      await this.fillAddRoleForm(roleName, descriptionText);
      const createResponse = await this.submitAddRoleAndWaitForCreate();
      if (!createResponse.ok()) {
        throw new Error(`Create role request failed with status ${createResponse.status()}.`);
      }

      await expect(this.getMessage('Role added successfully!')).toBeVisible({ timeout: 15000 });
      //await this.close.click();
      // await this.closeDialogBtn.click();
      //await this.waitForAddRoleDialogToClose();
      await this.page.keyboard.press('Escape');
    }

    getRoleRow(roleName) {
      return this.getRoleRowLocator(roleName).first();
    }

    getRoleActionButtons(roleName) {
      return this.getRoleRow(roleName).locator('button');
    }

    getRoleDetailsButton(roleName) {
      return this.getRoleActionButtons(roleName).nth(0);
    }

    getEditRoleButton(roleName) {
      return this.getRoleRow(roleName)
        .locator('button')
        .filter({ has: this.page.locator('svg.lucide-pen') })
        .first();
    }

    getManageMembersButton(roleName) {
      return this.getRoleRow(roleName)
        .locator('button')
        .filter({ has: this.page.locator('svg.lucide-user-plus') })
        .first();
    }

    getDeleteRoleButton(roleName) {
      return this.getRoleRow(roleName)
        .locator('button')
        .filter({ has: this.page.locator('svg.lucide-trash-2') })
        .first();
    }

    async openEditRoleDialog(roleName) {
      await this.getEditRoleButton(roleName).click();
      await expect(this.selectors.editRoleDialog).toBeVisible();
      return this.selectors.editRoleDialog;
    }

    async setRoleStatus(statusName) {
      await this.selectors.editRoleDialog.getByRole('button', { name: statusName }).click();
    }

    async saveEditRoleChanges() {
      await this.selectors.editRoleDialog.getByRole('button', { name: 'Save Changes' }).click();
      // Wait for the edit dialog to close before proceeding
      await expect(this.selectors.editRoleDialog).toBeHidden();
    }

    async openRoleDetailsDialog(roleName) {
      await this.getRoleDetailsButton(roleName).click();
      await expect(this.selectors.roleDetailsDialog).toBeVisible({ timeout: 15000 });
      return this.selectors.roleDetailsDialog;
    }

    async openManageRoleFromDetails() {
      await this.selectors.roleDetailsDialog.getByRole('button', { name: 'Manage Role' }).click();
      // Wait for the permissions panel to render inside the dialog
      await expect(this.selectors.roleDetailsDialog.getByText('Module Permissions')).toBeVisible({ timeout: 15000 });
    }

    async openManageRolePage(roleName) {
      await this.openRoleDetailsDialog(roleName);
      await this.openManageRoleFromDetails();
    }

    async expandFirstModulePermission() {
      await this.selectors.roleDetailsDialog.getByRole('button', { name: 'Expand module' }).first().click();
    }

    async checkFirstBrowsePermission() {
      await this.selectors.roleDetailsDialog.getByRole('checkbox', { name: 'Browse' }).first().check();
    }

    async uncheckFirstBrowsePermission() {
      await this.selectors.roleDetailsDialog.getByRole('checkbox', { name: 'Browse' }).first().uncheck();
    }

    async saveRolePermissions() {
      await this.selectors.roleDetailsDialog.getByRole('button', { name: 'Save' }).click();
    }

    getMembersDialog() {
      return this.page.getByRole('dialog', { name: /assign members|manage members|members/i }).first();
    }

    async closeMembersDialog(dialog = this.getMembersDialog()) {
      if (await dialog.isVisible().catch(() => false)) {
        const closeButton = dialog
          .locator('button')
          .filter({ has: dialog.locator('svg.lucide-x') })
          .first();

        await expect(closeButton).toBeVisible();
        await closeButton.click();
      }
      await expect(dialog).toBeHidden();
    }

    async openMembersDialog(roleName) {
      await this.getManageMembersButton(roleName).click();
      const dialog = this.getMembersDialog();
      await expect(dialog).toBeVisible();
      return dialog;
    }

    async selectFirstMemberInDialog(dialog = this.getMembersDialog()) {
      // Step 1: Click the "Assign Members" trigger to reveal the member search panel
      const pickerTrigger = dialog.getByRole('button', { name: 'Assign Members', exact: true });
      await pickerTrigger.click();

      // Step 2: Click "Search and select members..." to expand the user list inline
      const searchToggle = dialog.getByRole('button', { name: /search and select members/i });
      await expect(searchToggle).toBeVisible();
      await searchToggle.click();

      // Step 3: User buttons are the only buttons in the dialog containing "@" (email in label).
      // Wait for at least one to appear, then click the first.
      const firstUserButton = dialog.getByRole('button').filter({ hasText: /@/ }).first();
      await expect(firstUserButton).toBeVisible();
      await firstUserButton.click();

      // Close the dropdown by clicking the neutral dialog heading (click outside)
      await dialog.getByRole('heading', { name: 'Manage Members' }).click();

      // Step 4: Confirm selection registered — submit button becomes enabled
      //await expect(this.getAssignMembersSubmitButton(dialog)).toBeEnabled();
    }

    // Returns the footer "Assign Members (N)" submit button.
    // Uses hasText (contains) so it matches the dynamic count suffix like "(1)".
    // .last() skips the picker trigger which also contains "Assign Members".
    getAssignMembersSubmitButton(dialog = this.getMembersDialog()) {
      return dialog.getByRole('button').filter({ hasText: /assign members/i }).last();
    }

    async clickAssignMembers(dialog = this.getMembersDialog()) {
      const assignButton = this.getAssignMembersSubmitButton(dialog);
      await expect(assignButton).toBeVisible();
      await expect(assignButton).toBeEnabled();
      await assignButton.click();
    }

    async waitForMembersDialogToCloseIfClosed(dialog = this.getMembersDialog()) {
      await dialog.waitFor({ state: 'hidden', timeout: 1000 }).catch(() => { });
    }

    async removeFirstMemberFromDialog(dialog = this.getMembersDialog()) {
      const assignedRows = dialog.getByRole('row');
      const memberRow = assignedRows.nth(1);

      if ((await memberRow.count()) > 0) {
        const removeButton = memberRow.locator('button').first();
        await removeButton.click();
        return;
      }

      const removeButton = dialog.getByRole('button').filter({ hasText: /remove|delete/i }).first();
      await removeButton.click();
    }

    async saveMembersDialog(dialog = this.getMembersDialog()) {
      await this.clickAssignMembers(dialog);
      await expect(this.getMessage(/users assigned successfully/i)).toBeVisible({ timeout: 15000 });
      // Dialog auto-closes after a successful assignment.
      await expect(dialog).toBeHidden({ timeout: 10000 });
    }
    async assignFirstMemberToRole(roleName) {
      await this.searchRole(roleName);
      const dialog = await this.openMembersDialog(roleName);
      await this.selectFirstMemberInDialog(dialog);
      await this.saveMembersDialog(dialog);
    }

    getDeleteConfirmationButton() {
      return this.page.getByRole('button', { name: /yes, delete/i });
    }

    async openDeleteRoleDialog(roleName) {
      await this.getDeleteRoleButton(roleName).click();
      const confirmButton = this.getDeleteConfirmationButton();
      await expect(confirmButton).toBeVisible();
      return confirmButton;
    }

    async tryOpenDeleteRoleDialog(roleName) {
      await this.getDeleteRoleButton(roleName).click();
      return await this.getDeleteConfirmationButton().isVisible().catch(() => false);
    }

    async confirmDeleteRole() {
      await this.getDeleteConfirmationButton().click();
    }

    async deleteRole(roleName) {
      await this.openDeleteRoleDialog(roleName);
      await this.confirmDeleteRole();
    }

    async openDeletedHistory() {
      await this.selectors.deletedHistoryButton.click();
      await expect(this.page).toHaveURL(/\/roles\/deleted-history/);
    }

    async searchDeletedRole(roleName) {
      await this.selectors.deletedHistorySearchInput.fill(roleName);
      await this.selectors.deletedHistorySearchInput.press('Enter');
    }

    getDeletedRoleRow(roleName) {
      return this.page.getByRole('row', { name: new RegExp(roleName, 'i') }).first();
    }

    async openRestoreDeletedRoleDialog(roleName) {
      const deletedRow = this.getDeletedRoleRow(roleName);
      await expect(deletedRow).toBeVisible();
      await deletedRow.locator('button').nth(1).click();
    }

    async confirmRestoreRole() {
      await this.page.getByRole('button', { name: 'Yes, Restore' }).click();
    }

    async backFromDeletedHistory() {
      await this.selectors.backButton.click();
    }


  getModuleRow(moduleName) {
    return this.selectors.roleDetailsDialog
      .locator('div.rounded-xl.border')
      .filter({ has: this.page.locator(`span:text-is("${moduleName}")`) })
      .first();
  }

  getModuleExpandButton(moduleName) {
    return this.getModuleRow(moduleName)
      .locator('div.flex.items-center.justify-between')
      .first()
      .locator('button');
  }

  getModulePermissionCheckbox(moduleName, permissionName) {
    return this.getModuleRow(moduleName).getByRole('checkbox', { name: permissionName, exact: true });
  }

  async setModulePermission(moduleName, permissionName, enabled) {
    const checkbox = this.getModulePermissionCheckbox(moduleName, permissionName);

    if (!(await checkbox.isVisible().catch(() => false))) {
      await this.getModuleExpandButton(moduleName).click();
    }

    if (enabled) {
      await checkbox.check();
    } else {
      await checkbox.uncheck();
    }
  }

  async updateModulePermissions(roleName, moduleName, permissionUpdates) {
    await this.searchRole(roleName);
    await this.openManageRolePage(roleName);

    for (const { permission, enabled } of permissionUpdates) {
      await this.setModulePermission(moduleName, permission, enabled);
    }

    await this.saveRolePermissions();

    await expect(
      this.getMessage(/permissions assigned successfully|updated successfully/i)
    ).toBeVisible({ timeout: 15000 });
  }

  async assignDashboardBrowsePermission(roleName) {
    await this.updateModulePermissions(roleName, 'Dashboard', [{ permission: 'Browse', enabled: true }]);
  }

  async removeDashboardBrowsePermission(roleName) {
    await this.updateModulePermissions(roleName, 'Dashboard', [{ permission: 'Browse', enabled: false }]);
  }

   async selectAllPermissions() {
    const modules = this.selectors.roleDetailsDialog
        .locator('button[aria-label$="module"]');

    const totalModules = await modules.count();

    for (let i = 0; i < totalModules; i++) {

        // Expand current module if needed
        const expandButton = modules.nth(i);

        const label = await expandButton.getAttribute('aria-label');

        if (label?.includes('Expand')) {
            await expandButton.scrollIntoViewIfNeeded();
            await expandButton.click();
        }

        // Module checkbox is next to expand/collapse button
        const checkbox = expandButton.locator('xpath=following-sibling::input[1]');

        await checkbox.scrollIntoViewIfNeeded();

        if (!(await checkbox.isChecked())) {
            await checkbox.click();
        }
      }
    }
  }

  

  module.exports = {
    RolesPage,
  };
