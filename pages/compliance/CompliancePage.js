const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module base route is /compliance (constants/urls.js,
//   compliance).
// - The six compliance sub-areas are query-parameter routes
//   /compliance?tab=<area>. The tab values
//   (dashboard, policies, evidences, auditLogs, reports, settings)
//   come from the live compliance sub-menu hrefs captured in the
//   Phase 2 exploration (pages/Common/NavigationPage.js,
//   COMPLIANCE_AREAS).
// - The "Compliance" sidebar group was captured in the same
//   exploration.
//
// No content evidence exists for the compliance pages themselves:
// no dashboard widgets, policy listings, evidence task fields,
// audit log columns, report controls, or settings controls have
// been captured. The BRD (Section 10.16, PR-COMP-01..13, and
// Section 10.18 functional areas) defines My Items / Organization
// dashboard views, policy management, evidence submission and
// review, audit log viewing (read-only entries), report
// generation/export, and settings (frequency, grace period,
// reminder offsets, save/reset, Google Calendar); several of these
// (PR-COMP-05, 07..13) are To Confirm in the BRD.
//
// Safety constraint: compliance settings and evidence are shared
// application state, and compliance evidence and audit logs must
// not be editable or deletable (BRD, MOD-015 note). This Page
// Object performs route-level navigation only and never accepts or
// rejects evidence, edits settings, or touches audit log entries.
// Content locators require live application verification first.

class CompliancePage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Compliance module base route.
   *
   * The application may redirect to the default sub-area; the URL
   * assertion accepts any /compliance location.
   */
  async navigate() {
    await this.page.goto(this.urls.compliance, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/compliance(?:[?/#]|$)/, {
      timeout: 30000,
    });
  }

  /**
   * Open a compliance sub-area by its ?tab= query value.
   *
   * Supported tab values are the Phase 2 captured values
   * (pages/Common/NavigationPage.js, COMPLIANCE_AREAS):
   * dashboard, policies, evidences, auditLogs, reports, settings.
   *
   * @param {string} tab
   */
  async navigateToArea(tab) {
    await this.page.goto(`${this.urls.compliance}?tab=${tab}`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(
      new RegExp(`\\/compliance\\?tab=${tab}(?:[&\\/#].*)?$`),
      {
        timeout: 30000,
      },
    );
  }
}

module.exports = CompliancePage;
