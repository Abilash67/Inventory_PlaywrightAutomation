const { test } = require("@playwright/test");

const PurchasePage = require("../../pages/purchase/PurchasePage");
const NavigationPage = require("../../pages/Common/NavigationPage");

// Read-only Purchase Module navigation tests (roadmap execution).
//
// The repository holds no content evidence for the /purchaseModule
// page: no purchase request listings, lifecycle (create / review /
// approve / status) controls, or Vendor Details views have been
// captured. The BRD (Section 10.13, PR-PUR-01..04) requires Purchase
// Requests access, the applicable purchase request lifecycle,
// Vendor Details access, and purchase request status through the
// applicable tracking view.
//
// Safety constraint: purchase requests are financial transactions.
// These tests verify only what is evidenced, and never submit,
// review, approve, or otherwise mutate a purchase request or vendor
// record:
//   1. PUR-NAV-01 - the direct route /purchaseModule is reachable
//      (route readiness).
//   2. PUR-NAV-02 - the sidebar "Purchase Module" link reaches the
//      module (link captured in the Phase 2 sidebar exploration,
//      pages/Common/NavigationPage.js).
//
// Content-level and lifecycle workflows are deferred pending live
// application verification and a safe test-owned purchase data path;
// see the roadmap final report.

test.describe("Purchase Module", () => {
  test("PUR-NAV-01 - the Purchase Module is reachable by direct route", async ({
    page,
  }) => {
    const purchasePage = new PurchasePage(page);

    await purchasePage.navigate();
  });

  test("PUR-NAV-02 - the Purchase Module sidebar link reaches the module", async ({
    page,
  }) => {
    const navigationPage = new NavigationPage(page);

    // Land on the dashboard so the authenticated sidebar is rendered.
    await page.goto("/", {
      waitUntil: "domcontentloaded",
    });

    await navigationPage.navigateTo("purchaseModule");
  });
});
