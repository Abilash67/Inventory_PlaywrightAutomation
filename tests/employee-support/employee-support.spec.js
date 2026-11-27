const { test } = require("@playwright/test");

const EmployeeSupportPage = require("../../pages/employee-support/EmployeeSupportPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Employee Support navigation tests (Phase 2F).
//
// The repository holds no content evidence for the /support page: no tabs,
// listing columns, detail fields, search, filters, or row actions have been
// captured, and the BRD (Section 10.7, PR-SUP-01..05) names concepts
// (Active Requests, Closed Requests, Personal Device Requests, detail
// consistency, handler actions) without mapping them to verified UI labels.
// PR-SUP-05 (update / comment / close) is "To confirm" in the BRD, and
// Section 10.7 defines no ticket-creation requirement - requests are
// created in HR Requests (MOD-011) and Request Approvals (MOD-007).
//
// These tests therefore verify only what is evidenced, and never submit,
// update, comment, or close anything:
//   1. SUP-NAV-01 - the direct route /support is reachable (route readiness).
//   2. SUP-NAV-02 - the sidebar "Employee Support" link reaches the module
//      (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and state-changing workflows (listing columns, details,
// handler actions, validation) are deferred pending live application
// verification; see the Phase 2F report.

test.describe("Employee Support", () => {
  test("SUP-NAV-01 - the Employee Support module is reachable by direct route", async ({
    page,
  }) => {
    const employeeSupportPage = new EmployeeSupportPage(page);

    await employeeSupportPage.navigate();
  });

  test("SUP-NAV-02 - the Employee Support sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("employeeSupport");
  });
});
