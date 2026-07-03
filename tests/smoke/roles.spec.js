const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { buildFrameworkConfig } = require('../../config');
const { LoginPage } = require('../../pages/login.page');
const { RolesPage } = require('../../pages/roles.page');
const { UsersPage } = require('../../pages/users.page');
const { AuditPage } = require('../../pages/audit.page');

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

test.describe('Smoke - Roles Management', () => {
  test.describe.configure({ workers: 1, });

  test.beforeEach(async ({ page }) => {
    const loginPage = new LoginPage(page);
    const rolesPage = new RolesPage(page);
    const valid = resolveCredentials('validUser');

    await loginPage.openLogin(frameworkConfig.app.baseUrl);
    await expect(loginPage.selectors.usernameInput).toBeVisible();
    await expect(loginPage.selectors.passwordInput).toBeVisible();
    await loginPage.login(valid.username, valid.password);
    await expect(loginPage.getPostLoginIndicator()).toBeVisible({ timeout: 10000 });
    await rolesPage.openFromDashboard();
    await rolesPage.assertLoaded();
  });

  test('TC057 - Search role by exact name', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Search for the exact role name', async () => {
      await rolesPage.searchRole('Manager');
    });

    await test.step('Verify only the matching role is displayed', async () => {
      const rows = rolesPage.getTableRows();
      await expect(rows).toHaveCount(2);
      const matchedRow = rows.nth(1);
      await expect(matchedRow).toContainText('Manager');
      await expect(matchedRow).toContainText('Active');
      await expect(matchedRow).toContainText('0 users');
      await expect(matchedRow).toContainText('0 active');
    });
  });

  test('TC053 - Roles page loads successfully', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await expect(rolesPage.selectors.heading).toBeVisible();
    await expect(rolesPage.selectors.totalRolesText).toBeVisible();
    await expect(rolesPage.selectors.totalUsersText).toBeVisible();
    await expect(rolesPage.selectors.modulesText).toBeVisible();
    await expect(rolesPage.selectors.permissionCountText).toBeVisible();
    await expect(rolesPage.selectors.rolesTable).toBeVisible();
  });

  test('TC01 - Roles page renders key controls', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await expect(rolesPage.selectors.deletedHistoryButton).toBeVisible();
    await expect(rolesPage.selectors.searchInput).toBeVisible();
    await expect(rolesPage.selectors.roleNameSortButton).toBeVisible();
    await expect(rolesPage.selectors.statusSortButton).toBeVisible();
    await expect(rolesPage.selectors.rowsPerPageCombobox).toBeVisible();
  });

  test('TC02 - Add Role form validation errors are shown', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await rolesPage.openAddRoleDialog();
    await rolesPage.submitAddRole();
    await expect(rolesPage.getAddRoleValidationMessage('Role name is required')).toBeVisible();
    await expect(rolesPage.getAddRoleValidationMessage('Description is required')).toBeVisible();

    await rolesPage.fillAddRoleName('QA');
    await expect(
      rolesPage.getAddRoleValidationMessage('Role name must be at least 3 characters')
    ).toBeVisible();

    await rolesPage.fillAddRoleDescription('abc');
    await expect(
      rolesPage.getAddRoleValidationMessage('Description must be at least 5 characters')
    ).toBeVisible();
    await rolesPage.cancelAddRole();
  });

  test('TC056 - Create new role successfully', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const createdRoleName = RolesPage.buildRoleName('QAAutoRole');

    await rolesPage.createRole(createdRoleName);
  });

  test('TC059 - Edit role and assign permissions', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const createdRoleName = RolesPage.buildRoleName('QAAutoRole');

    await rolesPage.createRole(createdRoleName);
    await rolesPage.searchRole(createdRoleName);
    await expect(rolesPage.getRoleRow(createdRoleName)).toBeVisible();

    await rolesPage.openEditRoleDialog(createdRoleName);
    await rolesPage.setRoleStatus('Inactive');
    await rolesPage.saveEditRoleChanges();
    await expect(rolesPage.getMessage('Role update successfully!')).toBeVisible();

    await rolesPage.searchRole(createdRoleName);
    await expect(rolesPage.getRoleRow(createdRoleName)).toContainText('Inactive');

    await rolesPage.openRoleDetailsDialog(createdRoleName);
    await rolesPage.openManageRoleFromDetails();
    await expect(rolesPage.selectors.roleDetailsDialog.getByText('Module Permissions')).toBeVisible();
    await rolesPage.expandFirstModulePermission();
    await rolesPage.checkFirstBrowsePermission();
    await rolesPage.saveRolePermissions();
    await expect(rolesPage.getMessage('Permissions assigned successfully')).toBeVisible();

    await rolesPage.closeActiveDialog();
    await rolesPage.searchRole(createdRoleName);
    await expect(rolesPage.getRoleRow(createdRoleName).getByText('1 active')).toBeVisible();
  });

  test('TC060 - Assign user to role', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const roleName = RolesPage.buildRoleName('QAAssignMemberRole');

    await rolesPage.createRole(roleName);
    await rolesPage.filterRolesByName(roleName);
    const dialog = await rolesPage.openMembersDialog(roleName);
    await rolesPage.selectFirstMemberInDialog(dialog);
    await rolesPage.saveMembersDialog(dialog);
    //await rolesPage.filterRolesByName(roleName);
    await expect(rolesPage.getRoleRow(roleName)).toContainText('1 users');
  });

  test('TC061 - Remove assigned member', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const roleName = RolesPage.buildRoleName('QARemoveMemberRole');

    await test.step('Create a role and assign a member', async () => {
      await rolesPage.createRole(roleName);
      await rolesPage.assignFirstMemberToRole(roleName);
      await expect(
        rolesPage.getMessage(/members assigned successfully|updated successfully|successfully/i)
      ).toBeVisible();
    });

    await test.step('Open the assigned members dialog for the role', async () => {
      await rolesPage.searchRole(roleName);
      await rolesPage.openMembersDialog(roleName);
    });

    await test.step('Remove the assigned member and save', async () => {
      const dialog = rolesPage.getMembersDialog();
      await rolesPage.removeFirstMemberFromDialog(dialog);
      await rolesPage.saveMembersDialog(dialog);
    });

    await test.step('Verify the role shows no assigned users', async () => {
      await rolesPage.searchRole(roleName);
      await expect(rolesPage.getRoleRow(roleName)).toContainText(/0 users?/i);
    });
  });

  test('TC062 - Delete unused role', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const roleName = RolesPage.buildRoleName('QADeleteUnusedRole');

    await test.step('Create an unused role', async () => {
      await rolesPage.createRole(roleName);
    });

    await test.step('Delete the unused role', async () => {
      await rolesPage.searchRole(roleName);
      await rolesPage.deleteRole(roleName);
    });

    await test.step('Verify the role is removed', async () => {
      await expect(rolesPage.getMessage(new RegExp(`${roleName} deleted successfully`, 'i'))).toBeVisible();
      await rolesPage.searchRole(roleName);
      await expect(rolesPage.getRoleRow(roleName)).toHaveCount(0);
    });
  });

  test('TC063 - Delete used role', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const roleName = RolesPage.buildRoleName('QADeleteUsedRole');

    await test.step('Create a role and assign a member', async () => {
      await rolesPage.createRole(roleName);
      await rolesPage.assignFirstMemberToRole(roleName);
      await expect(
        rolesPage.getMessage(/members assigned successfully|updated successfully|successfully/i)
      ).toBeVisible();
    });

    await test.step('Attempt to delete a role that already has assigned users', async () => {
      await rolesPage.searchRole(roleName);
      await rolesPage.deleteRole(roleName);
    });

    await test.step('Verify the warning message is shown and the role remains', async () => {
      await expect(rolesPage.getMessage(/cannot delete|assigned users|has users assigned|in use/i)).toBeVisible();
      await expect(rolesPage.getRoleRow(roleName)).toBeVisible();
    });
  });

  test('TC064 - Create role without name', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Open the Add Role modal', async () => {
      await rolesPage.openAddRoleDialog();
    });

    await test.step('Fill only the description field', async () => {
      await rolesPage.fillAddRoleDescription('Role validation description');
    });

    await test.step('Submit the form and verify the name validation message', async () => {
      await rolesPage.submitAddRole();
      await expect(rolesPage.getAddRoleValidationMessage('Role name is required')).toBeVisible();
      await rolesPage.cancelAddRole();
    });
  });

  test('TC065 - Create role without description', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Open the Add Role modal', async () => {
      await rolesPage.openAddRoleDialog();
    });

    await test.step('Fill only the role name field', async () => {
      await rolesPage.fillAddRoleName('QA Role Without Description');
    });

    await test.step('Submit the form and verify the description validation message', async () => {
      await rolesPage.submitAddRole();
      await expect(rolesPage.getAddRoleValidationMessage('Description is required')).toBeVisible();
      await rolesPage.cancelAddRole();
    });
  });

  test('TC066 - Create role with description less than 5 characters', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Open the Add Role modal', async () => {
      await rolesPage.openAddRoleDialog();
    });

    await test.step('Fill the form with a short description', async () => {
      await rolesPage.fillAddRoleName('QA Role Short Description');
      await rolesPage.fillAddRoleDescription('abc');
    });

    await test.step('Submit the form and verify the minimum length validation', async () => {
      await rolesPage.submitAddRole();
      await expect(
        rolesPage.getAddRoleValidationMessage('Description must be at least 5 characters')
      ).toBeVisible();
      await rolesPage.cancelAddRole();
    });
  });

  test('TC067 - Create duplicate role name', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Attempt to create a role with an existing name', async () => {
      await rolesPage.openAddRoleDialog();
      await rolesPage.fillAddRoleForm('Manager', 'Duplicate role description');
      await rolesPage.submitAddRole();
      await rolesPage.cancelAddRole();
    });

    await test.step('Verify duplicate role is not created', async () => {
      await rolesPage.searchRole('Manager');
      await expect(rolesPage.getTableRows()).toHaveCount(2);
      await expect(rolesPage.getRoleRow('Manager')).toBeVisible();
    });
  });

  test('TC068 - Special characters only in role name', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Enter special characters only as role name and save', async () => {
      await rolesPage.openAddRoleDialog();
      await rolesPage.fillAddRoleName('@@@###');
      await rolesPage.submitAddRole();
    });

    await test.step('Verify a validation error is displayed', async () => {
      await expect(
        rolesPage.getAddRoleValidationMessage(/required|invalid|special|alphanumeric|letters/i)
      ).toBeVisible();
      await rolesPage.cancelAddRole();
    });
  });

  test('TC069 - Search non-existing role', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    await test.step('Search using random non-existing text', async () => {
      await rolesPage.searchRole(`non_existing_role_${Date.now()}`);
    });

    await test.step('Verify no records found state is displayed', async () => {
      await expect(rolesPage.getNoResultsMessage()).toBeVisible();
    });
  });

  test('TC070 - Delete role assigned to users', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    let deleteDialogOpened = false;

    await test.step('Attempt to delete a role that has assigned users', async () => {
      await rolesPage.searchRole('User');
      await expect(rolesPage.getRoleRow('User')).toContainText(/1 users?|1 user/i);
      deleteDialogOpened = await rolesPage.tryOpenDeleteRoleDialog('User');
      if (deleteDialogOpened) {
        await rolesPage.confirmDeleteRole();
      }
    });

    await test.step('Verify the system prevents deletion or shows a warning', async () => {
      if (deleteDialogOpened) {
        await expect(
          rolesPage.getMessage(/cannot delete|assigned users|has users assigned|in use/i)
        ).toBeVisible();
      }
      await expect(rolesPage.getRoleRow('User')).toBeVisible();
    });
  });

  test('TC071 - Save permissions without selecting any permission', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const roleName = RolesPage.buildRoleName('QANoPermissionRole');

    await test.step('Create a role and open the manage role page', async () => {
      await rolesPage.createRole(roleName);
      await rolesPage.openManageRolePage(roleName);
      await expect(rolesPage.selectors.roleDetailsDialog.getByText('Module Permissions')).toBeVisible();
    });

    await test.step('Save without selecting any permission', async () => {
      await rolesPage.saveRolePermissions();
    });

    await test.step('Verify no permission was applied', async () => {
      await rolesPage.searchRole(roleName);
      await expect(rolesPage.getRoleRow(roleName)).toContainText(/0 active/i);
    });
  });

  test('TC05 - Delete role and restore from deleted history', async ({ page }) => {
    const rolesPage = new RolesPage(page);
    const createdRoleName = RolesPage.buildRoleName('QARestoreRole');

    await test.step('Create a new role to delete and restore', async () => {
      await rolesPage.createRole(createdRoleName);
    });

    await test.step('Delete the created role', async () => {
      await rolesPage.searchRole(createdRoleName);
      await expect(rolesPage.getRoleRow(createdRoleName)).toBeVisible();
      await rolesPage.openDeleteRoleDialog(createdRoleName);
      await expect(
        rolesPage.getMessage(`Are you sure you want to delete ${createdRoleName}?`)
      ).toBeVisible();
      await rolesPage.confirmDeleteRole();
      await expect(
        rolesPage.getMessage(`${createdRoleName} deleted successfully`)
      ).toBeVisible();
    });

    await test.step('Restore the role from deleted history', async () => {
      await rolesPage.openDeletedHistory();
      await rolesPage.searchDeletedRole(createdRoleName);
      await expect(rolesPage.getDeletedRoleRow(createdRoleName)).toBeVisible();
      await rolesPage.openRestoreDeletedRoleDialog(createdRoleName);
      await expect(
        rolesPage.getMessage(`Are you sure you want to restore ${createdRoleName}?`)
      ).toBeVisible();
      await rolesPage.confirmRestoreRole();
      await expect(
        rolesPage.getMessage(`${createdRoleName} restored successfully`)
      ).toBeVisible();
    });

    await test.step('Return to Roles and verify the role is active again', async () => {
      await rolesPage.backFromDeletedHistory();
      await rolesPage.clearRoleSearch();
      await rolesPage.searchRole(createdRoleName);
      await expect(rolesPage.getRoleRow(createdRoleName)).toBeVisible();
    });
  });

  test('TC075 - Role name exceeding maximum length', async ({ page }) => {
  const rolesPage = new RolesPage(page);

  const longRoleName = 'A'.repeat(300);

  await test.step('Open Add Role dialog', async () => {
    await rolesPage.openAddRoleDialog();
  });

  await test.step('Enter role name exceeding allowed length', async () => {
    await rolesPage.fillAddRoleName(longRoleName);
    await rolesPage.fillAddRoleDescription(
      'Role created to verify maximum role name length validation'
    );
  });

  await test.step('Click Add Role', async () => {
    await rolesPage.submitAddRole();
  });

  await test.step('Verify role creation is prevented', async () => {
    // Expected behaviour
    await expect(
      rolesPage.getAddRoleValidationMessage(/maximum|max length|too long/i)
    ).toBeVisible();
  });
});


test('TC076 - Leading and trailing spaces in role name', async ({ page }) => {
  const rolesPage = new RolesPage(page);

  const actualRoleName = RolesPage.buildRoleName('QASpacesRole');
  const roleNameWithSpaces = `   ${actualRoleName}   `;

  await test.step('Open Add Role dialog', async () => {
    await rolesPage.openAddRoleDialog();
  });

  await test.step('Enter role name with leading and trailing spaces', async () => {
    await rolesPage.fillAddRoleName(roleNameWithSpaces);
    await rolesPage.fillAddRoleDescription(
      'Verify leading and trailing spaces are trimmed.'
    );
  });

  await test.step('Save the role', async () => {
    await rolesPage.submitAddRole();
    await expect(
      rolesPage.getMessage('Role added successfully!')
    ).toBeVisible();
    await rolesPage.page.keyboard.press('Escape');
  });

  await test.step('Verify role is saved without leading/trailing spaces', async () => {
    await rolesPage.searchRole(actualRoleName);
    await expect(
      rolesPage.getRoleRow(actualRoleName)
    ).toBeVisible();
  });
});


test('TC080 - Create role with 1000 character description', async ({ page }) => {
  const rolesPage = new RolesPage(page);

  const roleName = RolesPage.buildRoleName('QALongDescriptionRole');
  const longDescription = 'A'.repeat(1000);

  await test.step('Open Add Role dialog', async () => {
    await rolesPage.openAddRoleDialog();
  });

  await test.step('Enter role details', async () => {
    await rolesPage.fillAddRoleName(roleName);
    await rolesPage.fillAddRoleDescription(longDescription);
  });

  await test.step('Create the role', async () => {
    await rolesPage.submitAddRole();

    await expect(
      rolesPage.getMessage('Role added successfully!')
    ).toBeVisible();

    // Close dialog if your application keeps it open
    await rolesPage.closeAddRoleDialog();
  });

  await test.step('Verify the role is created successfully', async () => {
    await rolesPage.searchRole(roleName);

    await expect(
      rolesPage.getRoleRow(roleName)
    ).toBeVisible();
  });
});

test('TC081 - Refresh page during role edit', async ({ page }) => {
  const rolesPage = new RolesPage(page);

  const roleName = RolesPage.buildRoleName('QARefreshEditRole');

  await test.step('Create a role', async () => {
    await rolesPage.createRole(roleName);
  });

  await test.step('Open Edit Role dialog', async () => {
    await rolesPage.searchRole(roleName);
    await rolesPage.openEditRoleDialog(roleName);
  });

  await test.step('Modify role and refresh page', async () => {
    await rolesPage.setRoleStatus('Inactive');   // ya jo bhi field edit kar sakte ho

    await page.reload({
      waitUntil: 'domcontentloaded'
    });
  });

  console.log(await page.url());

await rolesPage.assertLoaded();

await expect(
  rolesPage.selectors.addRoleButton
).toBeVisible();
  });


  test('TC082 - Network interruption during save', async ({ page }) => {
    const rolesPage = new RolesPage(page);

    const roleName = RolesPage.buildRoleName('QANetworkRole');

    await rolesPage.openAddRoleDialog();

    await rolesPage.fillAddRoleName(roleName);
    await rolesPage.fillAddRoleDescription(
        'Verify network interruption during save.'
    );

    await page.route('**/api/v1/roles', route =>
  route.abort('internetdisconnected')
  );

   await test.step('Click Add Role', async () => {
    await rolesPage.submitAddRole();
  }); 

  await expect(
  page.getByText(/failed to add role/i)
).toBeVisible({ timeout: 10000 });

await page.unroute('**/api/v1/roles');
});

test('TC083 - Assign all permissions', async ({ page }) => {
  const rolesPage = new RolesPage(page);
  const roleName = RolesPage.buildRoleName('QAAllPermissionRole');

  await test.step('Create a new role', async () => {
    await rolesPage.createRole(roleName);
  });

  await test.step('Open Manage Permissions', async () => {
    await rolesPage.searchRole(roleName);

    await expect(
      rolesPage.getRoleRow(roleName)
    ).toBeVisible();

    await rolesPage.openRoleDetailsDialog(roleName);
    await rolesPage.openManageRoleFromDetails();

    await expect(
      rolesPage.selectors.roleDetailsDialog.getByText('Module Permissions')
    ).toBeVisible();
  });

  await test.step('Select all permissions', async () => {
    await rolesPage.selectAllPermissions();
  });

  await test.step('Save permissions', async () => {
    await rolesPage.saveRolePermissions();

    await expect(
      rolesPage.getMessage('Permissions assigned successfully')
    ).toBeVisible();

    // TC059 me bhi dialog close kiya tha
    await rolesPage.closeActiveDialog();
  });

  await test.step('Verify permissions assigned', async () => {
    await rolesPage.searchRole(roleName);

    await expect(
      rolesPage.getRoleRow(roleName)
    ).not.toContainText('0 active');
  });
});


test('TC084 - Verify Browse permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QABrowseRole');
  const user = {
    firstName: 'QA',
    lastName: 'BrowseUser',
    email: `qa.browseuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Create role', async () => {
    await rolesPage.createRole(roleName);
  });

  await test.step('Assign Dashboard Browse permission', async () => {
    await rolesPage.assignDashboardBrowsePermission(roleName);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Logout as Admin', async () => {
    await loginPage.logout();
  });

  await test.step('Login as Role User', async () => {
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify Dashboard is accessible', async () => {
    await expect(page).toHaveURL(/dashboard/);

    await expect(
      page.getByRole('heading', { name: /dashboard/i })
    ).toBeVisible();
  });
});

test('TC085 - Verify access denied without Browse permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QANoBrowseRole');
  const user = {
    firstName: 'QA',
    lastName: 'NoBrowseUser',
    email: `qa.nobrowseuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Configure role user with Dashboard Browse permission', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.assignDashboardBrowsePermission(roleName);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Remove Dashboard Browse permission', async () => {
    await rolesPage.removeDashboardBrowsePermission(roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Attempt to access the Dashboard', async () => {
    await expect(page).toHaveURL(/dashboard/);
    await expect(loginPage.getUnauthorizedHeading()).toBeVisible();
    await expect(loginPage.getUnauthorizedMessage()).toBeVisible();
  });
});

test('TC087 - Verify access denied without Read permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);
  const auditPage = new AuditPage(page);

  const roleName = RolesPage.buildRoleName('QAAuditReadRole');
  const user = {
    firstName: 'QA',
    lastName: 'AuditReadUser',
    email: `qa.auditreaduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Configure role user with Audit Browse and Read permissions', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Audit', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
    ]);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Ensure Audit Browse stays enabled and remove Audit Read', async () => {
    await rolesPage.updateModulePermissions(roleName, 'Audit', [
      { permission: 'Read', enabled: false },
    ]);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Open the Audit module', async () => {
    await auditPage.openAuditTrails();
    await auditPage.assertLoaded();
  });

  await test.step('Attempt a Read action and verify it is denied', async () => {
    await expect(auditPage.getViewRecordButton(0)).toHaveCount(0);
  });
});

test('TC088 - Verify Add permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAAddPermRole');
  const user = {
    firstName: 'QA',
    lastName: 'AddPermUser',
    email: `qa.addpermuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Add permission for Roles and Users modules', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Add', enabled: true },
    ]);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Add', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can create a new Role', async () => {
    const newRoleName = RolesPage.buildRoleName('QACreatedByAddPermUser');

    await rolesPage.openFromDashboard();
    await rolesPage.assertLoaded();
    await rolesPage.createRole(newRoleName);

    await rolesPage.searchRole(newRoleName);
    await expect(rolesPage.getRoleRow(newRoleName)).toBeVisible();
  });

  await test.step('Verify the user can create a new User', async () => {
    const newUser = {
      firstName: 'QA',
      lastName: 'CreatedByAddPermUser',
      email: `qa.createdbyaddpermuser.${Date.now()}@example.com`,
      password: 'Passw0rd!123',
    };

    await usersPage.openUserManagement();
    await usersPage.assertLoaded();
    await usersPage.createUser(newUser);

    await usersPage.searchUser(newUser.email);
    await expect(usersPage.getUserRow(newUser.email)).toBeVisible();
  });
});

test('TC089 - Verify access denied without Add permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QANoAddRole');
  const user = {
    firstName: 'QA',
    lastName: 'NoAddUser',
    email: `qa.noadduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Configure role user with Roles Browse and Add permissions', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Add', enabled: true },
    ]);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Ensure Roles Browse stays enabled and remove Roles Add', async () => {
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Add', enabled: false },
    ]);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Attempt to create a new Role', async () => {
    await rolesPage.openFromDashboard();
    await expect(rolesPage.selectors.heading).toBeVisible();
    await expect(rolesPage.selectors.addRoleButton).toBeHidden();
  });
});

test('TC090 - Verify Edit permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAEditPermRole');
  const user = {
    firstName: 'QA',
    lastName: 'EditPermUser',
    email: `qa.editpermuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Edit permission for Roles module', async () => {
    await rolesPage.createRole(roleName);
    // The Edit dialog fetches the role's current details to populate its form;
    // that fetch does not complete without Read, leaving the form empty and
    // "Save Changes" stuck on required-field validation. Read is granted here
    // alongside Edit to reflect that dependency.
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Edit', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can edit the role', async () => {
    await rolesPage.openFromDashboard();
    await expect(rolesPage.selectors.heading).toBeVisible();

    await rolesPage.searchRole(roleName);
    await rolesPage.openEditRoleDialog(roleName);
    await rolesPage.setRoleStatus('Inactive');
    await rolesPage.saveEditRoleChanges();
    await expect(rolesPage.getMessage('Role update successfully!')).toBeVisible();

    await rolesPage.searchRole(roleName);
    await expect(rolesPage.getRoleRow(roleName)).toContainText('Inactive');
  });
});

test('TC091 - Verify access denied without Edit permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QANoEditRole');
  const user = {
    firstName: 'QA',
    lastName: 'NoEditUser',
    email: `qa.noedituser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Configure role user with Roles Browse, Read and Edit permissions', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Edit', enabled: true },
    ]);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Ensure Browse and Read stay enabled and remove Roles Edit', async () => {
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Edit', enabled: false },
    ]);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can view Roles but cannot edit', async () => {
    await rolesPage.openFromDashboard();
    await expect(rolesPage.selectors.heading).toBeVisible();

    await rolesPage.searchRole(roleName);
    await expect(rolesPage.getRoleRow(roleName)).toBeVisible();
    await expect(rolesPage.getEditRoleButton(roleName)).toHaveCount(0);
  });
});

test('TC092 - Verify Delete permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QADeletePermRole');
  const user = {
    firstName: 'QA',
    lastName: 'DeletePermUser',
    email: `qa.deletepermuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read + Delete permission for Roles module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Delete', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can delete the role', async () => {
    await rolesPage.openFromDashboard();
    await expect(rolesPage.selectors.heading).toBeVisible();

    await rolesPage.searchRole(roleName);
    await rolesPage.deleteRole(roleName);
    await expect(rolesPage.getMessage(new RegExp(`${roleName} deleted successfully`, 'i'))).toBeVisible();

    await rolesPage.searchRole(roleName);
    await expect(rolesPage.getRoleRow(roleName)).toHaveCount(0);
  });
});

test('TC093 - Verify access denied without Delete permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QANoDeleteRole');
  const user = {
    firstName: 'QA',
    lastName: 'NoDeleteUser',
    email: `qa.nodeleteuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Configure role user with Roles Browse, Read and Delete permissions', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Delete', enabled: true },
    ]);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Ensure Browse and Read stay enabled and remove Roles Delete', async () => {
    await rolesPage.updateModulePermissions(roleName, 'Roles', [
      { permission: 'Delete', enabled: false },
    ]);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can view Roles but cannot delete', async () => {
    await rolesPage.openFromDashboard();
    await expect(rolesPage.selectors.heading).toBeVisible();

    await rolesPage.searchRole(roleName);
    await expect(rolesPage.getRoleRow(roleName)).toBeVisible();
    await expect(rolesPage.getDeleteRoleButton(roleName)).toHaveCount(0);
  });
});

test('TC094 - Verify Browse permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersBrowseRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersBrowseUser',
    email: `qa.usersbrowseuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can access and browse Users Management', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.searchUser(user.email);
    await expect(usersPage.getUserRow(user.email)).toBeVisible();
  });
});

test('TC095 - Verify access denied without Browse permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QANoUsersBrowseRole');
  const user = {
    firstName: 'QA',
    lastName: 'NoUsersBrowseUser',
    email: `qa.nousersbrowseuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Create role user without Browse permission on Users module', async () => {
    // A freshly created role has no permissions granted on any module by
    // default, so Browse is already absent here - no need to assign it and
    // then remove it.
    await rolesPage.createRole(roleName);
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Attempt to access Users Management', async () => {
    const usersManagementUrl = new URL('/data-management/users/management', frameworkConfig.app.baseUrl).toString();
    await page.goto(usersManagementUrl, { waitUntil: 'domcontentloaded' });

    await expect(loginPage.getUnauthorizedHeading()).toBeVisible();
    await expect(loginPage.getUnauthorizedMessage()).toBeVisible();
  });
});

test('TC096 - Verify Read permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersReadRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersReadUser',
    email: `qa.usersreaduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can perform the Read action', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.openUserDetails(user.email);
    await expect(usersPage.getUserDetailsDialog().getByText(user.email)).toBeVisible();
  });
});

test('TC097 - Verify access denied without Read permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersNoReadRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersNoReadUser',
    email: `qa.usersnoreaduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse permission only for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the Read action is denied', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.searchUser(user.email);
    await expect(usersPage.getUserRow(user.email)).toBeVisible();
    await expect(usersPage.getViewUserButton(user.email)).toHaveCount(0);
  });
});

test('TC098 - Verify Add permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersAddRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersAddUser',
    email: `qa.usersadduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Add permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Add', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can create a new User', async () => {
    const newUser = {
      firstName: 'QA',
      lastName: 'CreatedByUsersAddUser',
      email: `qa.createdbyusersadduser.${Date.now()}@example.com`,
      password: 'Passw0rd!123',
    };

    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();
    await usersPage.createUser(newUser);

    await usersPage.searchUser(newUser.email);
    await expect(usersPage.getUserRow(newUser.email)).toBeVisible();
  });
});

test('TC099 - Verify access denied without Add permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersNoAddRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersNoAddUser',
    email: `qa.usersnoadduser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse permission only for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can access Users Management but cannot create a new User', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();
    await expect(usersPage.selectors.addUserButton).toBeHidden();
  });
});

test('TC100 - Verify Edit permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersEditRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersEditUser',
    email: `qa.userseditreader.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };
  const targetUser = {
    firstName: 'QA',
    lastName: 'EditTargetUser',
    email: `qa.edittargetuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read + Edit permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Edit', enabled: true },
    ]);
  });

  await test.step('Create role user and a separate target user to edit', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
    await usersPage.createUser(targetUser);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can edit an existing User', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.openEditUser(targetUser.email);
    await usersPage.setUserStatus('Inactive');
    await usersPage.saveEditedUser();

    await usersPage.searchUser(targetUser.email);
    await expect(usersPage.getUserRow(targetUser.email)).toContainText('Inactive');
  });
});

test('TC101 - Verify access denied without Edit permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersNoEditRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersNoEditUser',
    email: `qa.usersnoedituser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can view Users Management but cannot edit', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.searchUser(user.email);
    await expect(usersPage.getUserRow(user.email)).toBeVisible();
    await expect(usersPage.getEditUserButton(user.email)).toHaveCount(0);
  });
});

test('TC102 - Verify Delete permission works', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersDeleteRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersDeleteUser',
    email: `qa.usersdeleteuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };
  const targetUser = {
    firstName: 'QA',
    lastName: 'DeleteTargetUser',
    email: `qa.deletetargetuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read + Delete permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
      { permission: 'Delete', enabled: true },
    ]);
  });

  await test.step('Create role user and a separate target user to delete', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
    await usersPage.createUser(targetUser);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can delete the target User', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.deleteUser(targetUser.email);
    await expect(
      usersPage.getMessage(new RegExp(`${targetUser.firstName} deleted successfully`, 'i'))
    ).toBeVisible();

    await usersPage.searchUser(targetUser.email);
    await expect(usersPage.getUserRow(targetUser.email)).toHaveCount(0);
  });
});

test('TC103 - Verify access denied without Delete permission', async ({ page }) => {
  test.setTimeout(90000);

  const loginPage = new LoginPage(page);
  const rolesPage = new RolesPage(page);
  const usersPage = new UsersPage(page);

  const roleName = RolesPage.buildRoleName('QAUsersNoDeleteRole');
  const user = {
    firstName: 'QA',
    lastName: 'UsersNoDeleteUser',
    email: `qa.usersnodeleteuser.${Date.now()}@example.com`,
    password: 'Passw0rd!123',
  };

  await test.step('Assign Browse + Read permission for Users module', async () => {
    await rolesPage.createRole(roleName);
    await rolesPage.updateModulePermissions(roleName, 'Users', [
      { permission: 'Browse', enabled: true },
      { permission: 'Read', enabled: true },
    ]);
  });

  await test.step('Create role user and assign role', async () => {
    await usersPage.openUserManagement();
    await usersPage.createUser(user);
    await usersPage.assignRoleToUser(user.email, roleName);
  });

  await test.step('Login as the assigned role user', async () => {
    await loginPage.logout();
    await loginPage.login(user.email, user.password);
  });

  await test.step('Verify the user can access Users Management but cannot delete', async () => {
    await usersPage.openUserManagement();
    await expect(usersPage.selectors.heading).toBeVisible();

    await usersPage.searchUser(user.email);
    await expect(usersPage.getUserRow(user.email)).toBeVisible();
    await expect(usersPage.getDeleteUserButton(user.email)).toHaveCount(0);
  });
});

});
