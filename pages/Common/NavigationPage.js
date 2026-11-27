const { expect } = require("@playwright/test");
const urls = require("../../constants/urls");

/**
 * Shared sidebar navigation for the authenticated Inventory application.
 *
 * Structure (evidence: Phase 2 sidebar HTML capture in
 * pw-exploration/out/report3.json and the sidebar.aria3.yaml tree):
 *
 *   nav.sideNavMenu
 *     group 1 "Inventory"  (collapsible section, expanded by default)
 *       Dashboard          /
 *       Inventory          /inventory
 *       User Management    /users
 *       Asset Management   /assets
 *       Request Approvals  /approval
 *       Employee Support    /support
 *       Configurations     /configuration
 *       Role Management    /roles
 *       HR Requests        /hrrequests
 *       Incident Reports   /incidentReports
 *       Reports            /inventoryReports
 *       Request Tracker    /requestTracker
 *       Purchase Module    /purchaseModule
 *     group 2 "Compliance" (expandable section; its sub-items use
 *       query-parameter routes, not separate paths)
 *       Dashboard          /compliance?tab=dashboard
 *       Policies           /compliance?tab=policies
 *       Evidence Tasks     /compliance?tab=evidences
 *       Audit Logs         /compliance?tab=auditLogs
 *       Reports            /compliance?tab=reports
 *       Settings           /compliance?tab=settings
 *
 * The two groups behave as an accordion: expanding one collapses the
 * other (verified by the Phase 2 sidebar capture, where expanding
 * Compliance hid the Inventory sub-items).
 */

// Menu keys -> visible link labels inside the Inventory group. Keys follow
// the names used in constants/urls.js.
const INVENTORY_CHILDREN = {
  dashboard: "Dashboard",
  inventory: "Inventory",
  userManagement: "User Management",
  assetManagement: "Asset Management",
  requestApprovals: "Request Approvals",
  employeeSupport: "Employee Support",
  configuration: "Configurations",
  roleManagement: "Role Management",
  hrRequests: "HR Requests",
  incidentReports: "Incident Reports",
  reports: "Reports",
  requestTracker: "Request Tracker",
  purchaseModule: "Purchase Module",
};

// Menu keys -> Compliance sub-area labels and their ?tab= query values.
// The tab values come from the live compliance sub-menu hrefs
// (sidebar.aria3.yaml), not from the menu labels.
const COMPLIANCE_AREAS = {
  dashboard: { label: "Dashboard", tab: "dashboard" },
  policies: { label: "Policies", tab: "policies" },
  evidenceTasks: { label: "Evidence Tasks", tab: "evidences" },
  auditLogs: { label: "Audit Logs", tab: "auditLogs" },
  reports: { label: "Reports", tab: "reports" },
  settings: { label: "Settings", tab: "settings" },
};

class NavigationPage {
  constructor(page) {
    this.page = page;
    this.urls = urls;

    // Navigation shell.
    this.navMenu = page.locator("nav.sideNavMenu");

    // The two collapsible top-level groups. Each .sideNavItem element's
    // visible text is only the group title (the sub-links live in a sibling
    // div.sideNavSubMenu), so a substring filter uniquely identifies each.
    this.inventoryGroup = this.navMenu
      .locator("div.sideNavItem")
      .filter({ hasText: /Inventory/ })
      .first();
    this.complianceGroup = this.navMenu
      .locator("div.sideNavItem")
      .filter({ hasText: /Compliance/ })
      .first();

    // Sub-menu containers: the captured structure has exactly two, in
    // order Inventory then Compliance.
    this.inventorySubmenu = this.navMenu.locator("div.sideNavSubMenu").first();
    this.complianceSubmenu = this.navMenu.locator("div.sideNavSubMenu").nth(1);

    // Expansion probes: links that exist under exactly one group.
    // "User Management" only appears in the Inventory group; "Policies"
    // only appears in the Compliance group. A collapsed group hides its
    // sub-menu, so visibility of the probe indicates expanded state.
    this.inventoryExpansionProbe = this.inventorySubmenu.getByRole("link", {
      name: "User Management",
      exact: true,
    });
    this.complianceExpansionProbe = this.complianceSubmenu.getByRole("link", {
      name: "Policies",
      exact: true,
    });

    // The banner user avatar opens /profile. Evidence: the banner block in
    // sidebar.aria3.yaml (group > button "profile" > img "profile"). The
    // Phase 2 exploration reached /profile by URL, so a click on the
    // avatar is NOT yet verified live; openProfile() documents this.
    this.profileButton = page.getByRole("button", { name: "profile" }).first();

    // Logout trigger, exposed as a locator only. This page object never
    // performs logout. The selector is the one observed on the dashboard
    // (pages/dashboard/DashboardPage.js); the logout control on other
    // pages has not been observed and should be verified before use.
    this.logoutButton = page.locator(
      "button.logoutButton.px-3.w-100.text-start",
    );
  }

  // ==========================================
  // Group state
  // ==========================================

  /**
   * Whether the Inventory group's sub-menu is currently visible.
   * @returns {Promise<boolean>}
   */
  async isInventoryGroupExpanded() {
    return this.inventoryExpansionProbe.isVisible();
  }

  /**
   * Whether the Compliance group's sub-menu is currently visible.
   * @returns {Promise<boolean>}
   */
  async isComplianceGroupExpanded() {
    return this.complianceExpansionProbe.isVisible();
  }

  /**
   * Expand the Inventory group if it is collapsed. Idempotent.
   * Expanding it collapses the Compliance group (accordion behavior).
   */
  async expandInventoryGroup() {
    if (!(await this.isInventoryGroupExpanded())) {
      await this.inventoryGroup.click({ timeout: 30000 });
    }
    await expect(this.inventoryExpansionProbe).toBeVisible({
      timeout: 30000,
    });
  }

  /**
   * Expand the Compliance group if it is collapsed. Idempotent.
   * Expanding it collapses the Inventory group (accordion behavior) and
   * navigates to /compliance?tab=dashboard (observed in Phase 2).
   */
  async expandComplianceGroup() {
    if (!(await this.isComplianceGroupExpanded())) {
      await this.complianceGroup.click({ timeout: 30000 });
    }
    await expect(this.complianceExpansionProbe).toBeVisible({
      timeout: 30000,
    });
  }

  /**
   * Collapse the Inventory group if it is expanded.
   */
  async collapseInventoryGroup() {
    if (await this.isInventoryGroupExpanded()) {
      await this.inventoryGroup.click({ timeout: 30000 });
    }
    await expect(this.inventoryExpansionProbe).toBeHidden({
      timeout: 30000,
    });
  }

  /**
   * Collapse the Compliance group if it is expanded.
   */
  async collapseComplianceGroup() {
    if (await this.isComplianceGroupExpanded()) {
      await this.complianceGroup.click({ timeout: 30000 });
    }
    await expect(this.complianceExpansionProbe).toBeHidden({
      timeout: 30000,
    });
  }

  // ==========================================
  // Navigation
  // ==========================================

  /**
   * Navigate to a module through the sidebar.
   *
   * @param {string} module One of the INVENTORY_CHILDREN keys
   *   (e.g. "userManagement", "requestApprovals") or one of the
   *   COMPLIANCE_AREAS keys (e.g. "policies", "evidenceTasks").
   *   Note "reports" means the Inventory Reports card page under
   *   INVENTORY_CHILDREN; Compliance Reports is "complianceReports".
   */
  async navigateTo(module) {
    if (INVENTORY_CHILDREN[module]) {
      const label = INVENTORY_CHILDREN[module];
      await this.expandInventoryGroup();
      const link = this.inventorySubmenu.getByRole("link", {
        name: label,
        exact: true,
      });
      await link.click({ timeout: 30000 });
      await this.page.waitForURL(this.urls[module], { timeout: 30000 });
      return;
    }

    const complianceKey =
      module === "complianceReports" ? "reports" : module;
    if (COMPLIANCE_AREAS[complianceKey]) {
      const { label, tab } = COMPLIANCE_AREAS[complianceKey];
      await this.expandComplianceGroup();
      const link = this.complianceSubmenu.getByRole("link", {
        name: label,
        exact: true,
      });
      await link.click({ timeout: 30000 });
      const target = `${this.urls.compliance}?tab=${tab}`;
      await this.page.waitForURL((url) => url.href.startsWith(target), {
        timeout: 30000,
      });
      return;
    }

    throw new Error(
      `navigateTo: unknown module "${module}". Known modules: ` +
        `${[...Object.keys(INVENTORY_CHILDREN), ...Object.keys(COMPLIANCE_AREAS)]
          .concat("complianceReports")
          .join(", ")}.`,
    );
  }

  /**
   * Open the Profile page through the banner user avatar.
   *
   * Evidence gap: the avatar control exists (sidebar.aria3.yaml banner
   * block) but Phase 2 reached /profile by URL; the click behavior is
   * unverified. If this times out, use this.urls.profile directly
   * (page.goto) until the avatar click is confirmed live.
   */
  async openProfile() {
    await this.profileButton.click({ timeout: 30000 });
    await this.page.waitForURL(/\/profile(\/|\?|$)/, {
      timeout: 30000,
    });
  }

  // ==========================================
  // Logout (locator capability only — never invoked here)
  // ==========================================

  /**
   * The logout trigger observed on the dashboard. Consumers (e.g. the
   * logout specs) drive the click and confirmation themselves; this
   * property is the access point for the control.
   * @returns {import("@playwright/test").Locator}
   */
  get logout() {
    return this.logoutButton;
  }
}

module.exports = NavigationPage;
module.exports.INVENTORY_CHILDREN = INVENTORY_CHILDREN;
module.exports.COMPLIANCE_AREAS = COMPLIANCE_AREAS;
