const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (Phase 2F, read-only audit):
//
// Verified route evidence:
// - The module route is /support (constants/urls.js, employeeSupport).
// - The dashboard "View your Requests" quick link lands on /support
//   (pages/dashboard/DashboardPage.js, openViewRequests).
// - The sidebar link "Employee Support" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the /support page:
// no tab labels, listing columns, detail fields, search, filters, or
// row actions have been captured. The BRD (Section 10.7, PR-SUP-01..05)
// names the concepts (Active Requests, Closed Requests, Personal Device
// Requests, detail consistency, handler actions) but the UI mapping of
// each concept to concrete labels is unverified. PR-SUP-05 (update /
// comment / close) is "To confirm" in the BRD, and Section 10.7 defines
// no ticket-creation requirement - requests are created in HR Requests
// (MOD-011) and Request Approvals (MOD-007).
//
// This Page Object therefore only performs route-level navigation.
// Content locators must be added after live application verification.

class EmployeeSupportPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Employee Support module by direct route.
   *
   * Expected URL: /support
   */
  async navigate() {
    await this.page.goto(this.urls.employeeSupport, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/support(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = EmployeeSupportPage;
