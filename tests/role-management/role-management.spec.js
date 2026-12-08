const { test } = require("@playwright/test");

const RoleManagementPage = require("../../pages/role-management/RoleManagementPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Role Management navigation tests (roadmap execution).
//
// The repository holds no content evidence for the /roles page: no role
// listing, action-category definitions, or permission-edit controls
// have been captured. The BRD (Section 10.9, PR-ROLE-01..05) requires
// configured role names to be displayed and maintained, Action
// Categories to define role functions, and permission changes to
// affect application access.
//
// Safety constraint: role and permission records are shared
// application configuration. These tests verify only what is
// evidenced, and never create, edit, or remove a role or permission:
//   1. ROLE-NAV-01 - the direct route /roles is reachable (route
//      readiness).
//   2. ROLE-NAV-02 - the sidebar "Role Management" link reaches the
//      module (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and state-changing workflows (role listing, action
// categories, permission edits) are deferred pending live application
// verification; see the roadmap final report.

test.describe("Role Management", () => {
  test("ROLE-NAV-01 - the Role Management module is reachable by direct route", async ({
    page,
  }) => {
    const roleManagementPage = new RoleManagementPage(page);

    await roleManagementPage.navigate();
  });

  test("ROLE-NAV-02 - the Role Management sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("roleManagement");
  });
});
