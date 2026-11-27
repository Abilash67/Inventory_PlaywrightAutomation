const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Evidence status of this Page Object (roadmap execution, read-only audit):
//
// Verified route evidence:
// - The module route is /purchaseModule (constants/urls.js,
//   purchaseModule).
// - The sidebar link "Purchase Module" was captured in the Phase 2
//   sidebar exploration (pages/Common/NavigationPage.js).
//
// No content evidence exists in the repository for the
// /purchaseModule page: no purchase request listings, lifecycle
// (create / review / approve / status) controls, or Vendor Details
// views have been captured. The BRD (Section 10.13, PR-PUR-01..04)
// requires Purchase Requests access, the applicable purchase request
// lifecycle, Vendor Details access, and purchase request status
// through the applicable tracking view.
//
// Safety constraint: purchase requests are financial transactions.
// This Page Object performs route-level navigation only and never
// submits, reviews, approves, or otherwise mutates a purchase
// request or vendor record. Content locators require live
// application verification first.

class PurchasePage {
  constructor(page) {
    this.page = page;
    this.urls = urls;
  }

  /**
   * Open the Purchase Module by direct route.
   *
   * Expected URL: /purchaseModule
   */
  async navigate() {
    await this.page.goto(this.urls.purchaseModule, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.page).toHaveURL(/\/purchaseModule(?:\/)?$/, {
      timeout: 30000,
    });
  }
}

module.exports = PurchasePage;
