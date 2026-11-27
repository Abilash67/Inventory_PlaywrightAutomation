const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (Phase 2G, read-only audit):
//
// Verified route evidence:
// - The module route is /configuration (constants/urls.js,
//   configuration).
// - The sidebar link "Configurations" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the /configuration
// page: no tab or section labels, listing fields, search, filters,
// or row actions have been captured. The BRD (Section 10.8,
// PR-CONF-01..11) names the configuration areas (Technical Asset
// Type, Non-Technical Asset Type, License Type, Designations,
// Departments, Email Notifications, Approval Group, Vault
// configuration, Incident Management configuration) but the UI
// mapping of each area to concrete tabs or sections is unverified.
// PR-CONF-11 (cancel/reset discards unsaved changes) is "To confirm"
// in the BRD.
//
// Safety constraint: configuration changes affect the entire
// application, so this Page Object performs route-level navigation
// and inspection only. It never submits, saves, resets, or deletes
// configuration values. Content locators and any state-changing
// workflows require live application verification first.

class ConfigurationsPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Configurations module by direct route.
   *
   * Expected URL: /configuration
   */
  async navigate() {
    await this.page.goto(this.urls.configuration, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/configuration(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = ConfigurationsPage;
