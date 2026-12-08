const { test } = require("@playwright/test");

const ConfigurationsPage = require("../../pages/configurations/ConfigurationsPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Configurations navigation tests (Phase 2G).
//
// The repository holds no content evidence for the /configuration page:
// no tabs or sections, listing fields, search, filters, or row actions
// have been captured. The BRD (Section 10.8, PR-CONF-01..11) names the
// configuration areas (Technical Asset Type, Non-Technical Asset
// Type, License Type, Designations, Departments, Email Notifications,
// Approval Group, Vault configuration, Incident Management
// configuration) without mapping them to verified UI labels.
//
// Safety constraint: configuration changes affect the entire
// application. These tests therefore verify only what is evidenced,
// and never submit, save, reset, or delete any configuration value:
//   1. CONF-NAV-01 - the direct route /configuration is reachable
//      (route readiness).
//   2. CONF-NAV-02 - the sidebar "Configurations" link reaches the
//      module (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and state-changing workflows (listing areas, details,
// edit/save, validation, reset) are deferred pending live application
// verification; see the Phase 2G report.

test.describe("Configurations", () => {
  test("CONF-NAV-01 - the Configurations module is reachable by direct route", async ({
    page,
  }) => {
    const configurationsPage = new ConfigurationsPage(page);

    await configurationsPage.navigate();
  });

  test("CONF-NAV-02 - the Configurations sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("configuration");
  });
});
