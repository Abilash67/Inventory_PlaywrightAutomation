const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module route is /hrrequests (constants/urls.js, hrRequests).
// - The sidebar link "HR Requests" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the /hrrequests
// page: no New Joiner / NOC request listings, status fields, or
// creation forms have been captured. The BRD (Section 10.10,
// PR-HR-01..04) requires New Joiner and NOC requests to be available
// according to permissions, and their status to be reflected in the
// relevant tracking view (Request Tracker).
//
// Safety constraint: HR request records feed the shared QA approval
// and tracking data. This Page Object performs route-level navigation
// only. Creating requests would mutate shared QA data and has no
// safe test-owned path, so no state-changing workflow is implemented.
// Content locators require live application verification first.

class HRRequestsPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the HR Requests module by direct route.
   *
   * Expected URL: /hrrequests
   */
  async navigate() {
    await this.page.goto(this.urls.hrRequests, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/hrrequests(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = HRRequestsPage;
