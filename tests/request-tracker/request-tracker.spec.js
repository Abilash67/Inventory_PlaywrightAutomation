const { test } = require("@playwright/test");

const RequestTrackerPage = require("../../pages/request-tracker/RequestTrackerPage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Request Tracker navigation tests (roadmap execution).
//
// The repository holds no content evidence for the /requestTracker
// page: no tracking listings for Asset, New Joiner, Personal Device,
// or Purchase requests, status columns, owner or status-history views
// have been captured. The BRD (Section 10.12, PR-TRACK-01..07)
// requires the four request categories to be available for tracking,
// displayed status to correspond to the current workflow state, and
// request owner plus status history to be viewable (PR-TRACK-07 is
// To Confirm in the BRD).
//
// Safety constraint: the tracker views shared QA request data. These
// tests verify only what is evidenced, and never create, update, or
// status-change a request:
//   1. TRACK-NAV-01 - the direct route /requestTracker is reachable
//      (route readiness).
//   2. TRACK-NAV-02 - the sidebar "Request Tracker" link reaches the
//      module (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level workflows (category listings, status/history views)
// are deferred pending live application verification; see the
// roadmap final report.

test.describe("Request Tracker", () => {
  test("TRACK-NAV-01 - the Request Tracker module is reachable by direct route", async ({
    page,
  }) => {
    const requestTrackerPage = new RequestTrackerPage(page);

    await requestTrackerPage.navigate();
  });

  test("TRACK-NAV-02 - the Request Tracker sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("requestTracker");
  });
});
