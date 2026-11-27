const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module route is /incidentReports (constants/urls.js,
//   incidentReports).
// - The sidebar link "Incident Reports" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the
// /incidentReports page: no Incident Summary widgets, report
// listings, filters, or reporting forms have been captured. The BRD
// (Section 10.11, PR-INC-01..06) requires Incident Summary and
// Incident Reports access for authorised users, configured report
// filters/actions, and incident reporting with required details
// (title, severity, description - To Confirm); PR-INC-06
// (assign / update / close incidents) is To Confirm.
//
// Safety constraint: incident records are shared QA data. This Page
// Object performs route-level navigation only and never reports,
// assigns, updates, or closes an incident. Content locators require
// live application verification first.

class IncidentReportsPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Incident Reports module by direct route.
   *
   * Expected URL: /incidentReports
   */
  async navigate() {
    await this.page.goto(this.urls.incidentReports, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/incidentReports(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = IncidentReportsPage;
