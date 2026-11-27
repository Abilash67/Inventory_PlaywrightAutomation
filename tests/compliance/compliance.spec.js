const { test } = require("@playwright/test");

const CompliancePage = require("../../pages/compliance/CompliancePage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Compliance navigation tests (roadmap execution).
//
// The repository holds no content evidence for the compliance pages:
// no dashboard widgets, policy listings, evidence task fields, audit
// log columns, report controls, or settings controls have been
// captured. The BRD (Section 10.16, PR-COMP-01..13, and Section 10.18
// functional areas) defines My Items / Organization dashboard views,
// policy management, evidence submission and review, audit log
// viewing, report generation/export, and settings; several of these
// requirements are To Confirm in the BRD.
//
// The six sub-areas are query-parameter routes; the tab values are
// the live hrefs captured in the Phase 2 exploration
// (pages/Common/NavigationPage.js, COMPLIANCE_AREAS). The base route
// may redirect to the default sub-area, so the base assertion
// accepts any /compliance location.
//
// Safety constraint: compliance settings and evidence are shared
// application state, and compliance evidence and audit logs must not
// be editable or deletable (BRD, MOD-015 note). These tests verify
// only route reachability, and never accept or reject evidence, edit
// settings, or touch audit log entries:
//   1. COMP-NAV-01 - the base route /compliance is reachable.
//   2. COMP-NAV-02 - each captured ?tab= sub-area route is reachable
//      (dashboard, policies, evidences, auditLogs, reports,
//      settings).
//   3. COMP-NAV-03 - the "Compliance" sidebar group expands and its
//      sub-area links are present (group structure captured in the
//      Phase 2 exploration).
//
// Content-level and state-changing workflows are deferred pending
// live application verification and BRD confirmation; see the
// roadmap final report.

const COMPLIANCE_TABS = ["dashboard", "policies", "evidences", "auditLogs", "reports", "settings"];

test.describe("Compliance", () => {
  test("COMP-NAV-01 - the Compliance base route is reachable", async ({ page }) => {
    const compliancePage = new CompliancePage(page);

    await compliancePage.navigate();
  });

  test("COMP-NAV-02 - each Compliance sub-area route is reachable", async ({
    page,
  }) => {
    const compliancePage = new CompliancePage(page);

    for (const tab of COMPLIANCE_TABS) {
      await compliancePage.navigateToArea(tab);
    }
  });

  test("COMP-NAV-03 - the Compliance sidebar group exposes its sub-area links", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    // The sidebar Compliance group was captured in the Phase 2
    // exploration (COMPLIANCE_AREAS). Opening it verifies the group
    // structure; expanding it navigates to /compliance?tab=dashboard
    // (observed in Phase 2), so only group expansion is asserted
    // here.
    await navigationPage.expandComplianceGroup();

    for (const area of Object.values(NavigationPage.COMPLIANCE_AREAS)) {
      await navigationPage.complianceSubmenu
        .getByRole("link", {
          name: area.label,
          exact: true,
        })
        .waitFor({ state: "visible", timeout: 30000 });
    }
  });
});
