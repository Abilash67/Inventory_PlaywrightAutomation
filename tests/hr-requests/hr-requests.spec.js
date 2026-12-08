const { test } = require("@playwright/test");

const HRRequestsPage = require("../../pages/hr-requests/HRRequestsPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only HR Requests navigation tests (roadmap execution).
//
// The repository holds no content evidence for the /hrrequests page:
// no New Joiner / NOC request listings, status fields, or creation
// forms have been captured. The BRD (Section 10.10, PR-HR-01..04)
// requires New Joiner and NOC requests to be available according to
// permissions, and their status to be reflected in the relevant
// tracking view.
//
// Safety constraint: HR request records feed the shared QA approval
// and tracking data, and no safe test-owned creation path exists.
// These tests verify only what is evidenced, and never create,
// update, or submit an HR request:
//   1. HR-NAV-01 - the direct route /hrrequests is reachable (route
//      readiness).
//   2. HR-NAV-02 - the sidebar "HR Requests" link reaches the module
//      (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and state-changing workflows (request creation,
// status flows) are deferred pending live application verification
// and a safe test-owned data path; see the roadmap final report.

test.describe("HR Requests", () => {
  test("HR-NAV-01 - the HR Requests module is reachable by direct route", async ({
    page,
  }) => {
    const hrRequestsPage = new HRRequestsPage(page);

    await hrRequestsPage.navigate();
  });

  test("HR-NAV-02 - the HR Requests sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("hrRequests");
  });
});
