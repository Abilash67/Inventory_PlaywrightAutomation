const { test } = require("@playwright/test");

const IncidentReportsPage = require("../../pages/incident-reports/IncidentReportsPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Incident Reports navigation tests (roadmap execution).
//
// The repository holds no content evidence for the /incidentReports
// page: no Incident Summary widgets, report listings, filters, or
// reporting forms have been captured. The BRD (Section 10.11,
// PR-INC-01..06) requires Incident Summary and Incident Reports
// access for authorised users and configured report filters/actions;
// incident reporting and handler workflows (PR-INC-05/06) are To
// Confirm in the BRD.
//
// Safety constraint: incident records are shared QA data. These
// tests verify only what is evidenced, and never report, assign,
// update, or close an incident:
//   1. INC-NAV-01 - the direct route /incidentReports is reachable
//      (route readiness).
//   2. INC-NAV-02 - the sidebar "Incident Reports" link reaches the
//      module (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and state-changing workflows (summary views, report
// filters, incident reporting) are deferred pending live application
// verification and BRD confirmation; see the roadmap final report.

test.describe("Incident Reports", () => {
  test("INC-NAV-01 - the Incident Reports module is reachable by direct route", async ({
    page,
  }) => {
    const incidentReportsPage = new IncidentReportsPage(page);

    await incidentReportsPage.navigate();
  });

  test("INC-NAV-02 - the Incident Reports sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("incidentReports");
  });
});
