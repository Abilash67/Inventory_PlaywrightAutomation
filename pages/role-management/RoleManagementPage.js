const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module route is /roles (constants/urls.js, roleManagement).
// - The sidebar link "Role Management" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the /roles page:
// no role listing, action-category definitions, or permission-edit
// controls have been captured. The BRD (Section 10.9, PR-ROLE-01..05)
// requires configured role names to be displayed and maintained,
// Action Categories to define role functions, and permission changes
// to affect application access; PR-ROLE-04/05 need multiple role
// accounts to verify.
//
// Safety constraint: role and permission records are shared application
// configuration. This Page Object performs route-level navigation only
// and never creates, edits, or removes a role or permission. Content
// locators and state-changing workflows require live application
// verification first.

class RoleManagementPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Role Management module by direct route.
   *
   * Expected URL: /roles
   */
  async navigate() {
    await this.page.goto(this.urls.roleManagement, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/roles(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = RoleManagementPage;
