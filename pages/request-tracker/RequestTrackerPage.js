const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module route is /requestTracker (constants/urls.js,
//   requestTracker).
// - The sidebar link "Request Tracker" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the
// /requestTracker page: no tracking listings for Asset, New Joiner,
// Personal Device, or Purchase requests, status columns, owner or
// status-history views have been captured. The BRD (Section 10.12,
// PR-TRACK-01..07) requires the four request categories to be
// available for tracking, displayed status to correspond to the
// current workflow state, and request owner plus status history to
// be viewable (PR-TRACK-07 is To Confirm in the BRD).
//
// Safety constraint: this Page Object performs route-level navigation
// only. Request Tracker views shared QA request data read-only; no
// request is created, updated, or status-changed from it. Content
// locators require live application verification first.

class RequestTrackerPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Request Tracker module by direct route.
   *
   * Expected URL: /requestTracker
   */
  async navigate() {
    await this.page.goto(this.urls.requestTracker, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/requestTracker(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = RequestTrackerPage;
