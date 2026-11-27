const { expect } = require("@playwright/test");

const urls = require("../../constants/urls");

// Category-aware configuration for the Request Approval module.
//
// tabName: Regex matching the category tab label.
// columns: Verified listing headers for that category.
// detailsAction: Row button that opens the details/confirmation view.
// detailFields: Verified labels inside that view.
//
// This Page Object only opens and reads interfaces.
// It never submits an approval, rejection, assignment, audit,
// reminder, or chat message.

const CATEGORIES = {
  "New Asset / Maintenance": {
    tabName: /New Asset\s*\/\s*Maintenance/i,
    columns: [
      "Requested By",
      "Request Type",
      "Requested Date",
      "Priority",
      "Actions",
    ],
    detailsAction: "View",
    detailFields: ["Request ID", "Requested Type", "Asset Type", "Note"],
  },

  "New Joinee": {
    tabName: /New Joinee/i,
    columns: [
      "Joinee Name",
      "Designation",
      "Joining Date",
      "Location",
      "Actions",
    ],
    detailsAction: "View",
    detailFields: [
      "Request Id",
      "Joinee Name",
      "Designation",
      "Joining Date",
      "Note",
    ],
  },

  NOC: {
    tabName: /NOC/i,
    columns: [
      "Employee Details",
      "Last Working Day",
      "Requested Date",
      "Actions",
    ],
    detailsAction: "View",
    detailFields: [
      "Request ID",
      "System Admin Confirmation",
      "Manager Confirmation",
    ],
  },

  "Personal Device": {
    tabName: /Personal Device/i,
    columns: [
      "Request ID",
      "Requested By",
      "Start Date",
      "End Date",
      "Actions",
    ],
    detailsAction: "Details",
    detailFields: ["Requested By", "Device RAM", "Device Model", "Purpose"],
  },
};

// Personal Device audit checklist items verified in Phase 1.
const AUDIT_CHECKLIST = [
  "Anti-Virus",
  "Device Security",
  "Genuine Softwares",
  "System Safety",
  "System Storage",
];

class RequestApprovalsPage {
  constructor(page) {
    this.page = page;

    // Module heading.
    this.heading = page.getByText("Request Approvals", { exact: true }).first();

    // Category tabs.
    this.tabs = page.getByRole("tab");

    // Listing and pagination controls.
    this.totalRows = page.getByText(/Total Rows/i);
    this.pageIndicator = page.getByText(/Page \d+ of \d+/i);

    this.rowsPerPageSelect = page.getByRole("combobox").first();

    this.rowsPerPageOptions = page.locator("select option");
  }

  // ==========================================
  // Common functionality
  // ==========================================

  /**
   * Validate category name and return its configuration.
   *
   * @param {string} name
   * @returns {object}
   */
  getCategoryConfig(name) {
    const config = CATEGORIES[name];

    if (!config) {
      throw new Error(
        `Unknown Request Approval category: "${name}". ` +
          `Supported categories: ${Object.keys(CATEGORIES).join(", ")}`,
      );
    }

    return config;
  }

  /**
   * Open the Request Approvals module.
   *
   * Expected URL: /approval
   * Default category: New Asset / Maintenance
   */
  async navigate() {
    await this.page.goto(urls.requestApprovals, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await expect(this.heading).toBeVisible({
      timeout: 30000,
    });
  }

  /**
   * Return the category tab matching the configured category.
   *
   * @param {string} name
   */
  tab(name) {
    const config = this.getCategoryConfig(name);

    return this.page.getByRole("tab", {
      name: config.tabName,
    });
  }

  /**
   * Select a category and wait for its table header and data rows.
   *
   * @param {string} name
   * @returns {Promise<boolean>}
   */
  async selectCategory(name) {
    const config = this.getCategoryConfig(name);

    await this.tab(name).click({
      timeout: 30000,
    });

    await this.page
      .getByRole("columnheader", {
        name: config.columns[0],
        exact: true,
      })
      .first()
      .waitFor({
        state: "visible",
        timeout: 30000,
      });

    return this.waitForTableRows();
  }

  /**
   * Return data rows containing at least one row-action button.
   *
   * The header row is excluded because it does not contain buttons.
   */
  dataRows() {
    return this.page.getByRole("row").filter({
      has: this.page.getByRole("button"),
    });
  }

  /**
   * Wait for the first data row to become visible.
   *
   * Returns:
   * true  - A data row was observed.
   * false - The readiness timeout expired.
   *
   * A false result does not prove that the table is empty.
   */
  async waitForTableRows() {
    try {
      await this.dataRows().first().waitFor({
        state: "visible",
        timeout: 20000,
      });

      return true;
    } catch (error) {
      if (error.name === "TimeoutError") {
        return false;
      }

      throw error;
    }
  }

  /**
   * Read visible category tab labels.
   */
  async getCategoryTabs() {
    return this.tabs.allTextContents();
  }

  /**
   * Verify all configured column headers.
   *
   * @param {string} name
   */
  async verifyColumns(name) {
    const config = this.getCategoryConfig(name);

    await Promise.all(
      config.columns.map((column) =>
        expect(
          this.page.getByRole("columnheader", {
            name: column,
            exact: true,
          }),
        ).toBeVisible({
          timeout: 30000,
        }),
      ),
    );
  }

  /**
   * Return rows containing a specific action button.
   *
   * @param {string} actionName
   */
  actionRow(actionName) {
    return this.page.getByRole("row").filter({
      has: this.page.getByRole("button", {
        name: actionName,
        exact: true,
      }),
    });
  }

  /**
   * Return the most recently opened dialog.
   */
  dialog() {
    return this.page.getByRole("dialog").last();
  }

  /**
   * Close the currently open dialog.
   *
   * Prefers a Close or Cancel button.
   * Falls back to Escape.
   *
   * Does not submit or confirm any operation.
   */
  async closeDialog() {
    const dialog = this.dialog();

    await expect(dialog).toBeVisible({
      timeout: 15000,
    });

    const closeButtons = dialog.getByRole("button", {
      name: /close|cancel/i,
    });

    const count = await closeButtons.count();

    if (count > 0) {
      await closeButtons.first().click({
        timeout: 15000,
      });
    } else {
      await this.page.keyboard.press("Escape");
    }

    await expect(dialog).toBeHidden({
      timeout: 15000,
    });
  }

  /**
   * Return the search input for a category.
   *
   * Returns null if no verified search input exists.
   */
  searchInput(name) {
    this.getCategoryConfig(name);

    const placeholders = {
      "New Asset / Maintenance": /Search Users/i,
      "New Joinee": /Search New Joinees/i,
    };

    const pattern = placeholders[name];

    return pattern ? this.page.getByPlaceholder(pattern) : null;
  }

  // ==========================================
  // Read-only details / confirmation views
  // ==========================================

  /**
   * Open the configured details view for a category.
   *
   * @param {string} name
   */
  async openDetails(name) {
    const config = this.getCategoryConfig(name);

    return this.openRowView(config.detailsAction);
  }

  /**
   * Verify configured detail fields inside the open dialog.
   *
   * @param {string} name
   */
  async verifyDetailFields(name) {
    const config = this.getCategoryConfig(name);
    const dialog = this.dialog();

    await Promise.all(
      config.detailFields.map((field) =>
        expect(dialog.getByText(field).first()).toBeVisible({
          timeout: 30000,
        }),
      ),
    );
  }

  // ==========================================
  // Category-specific read-only interfaces
  // ==========================================

  /**
   * Open a row action dialog.
   *
   * This method only opens the interface.
   * It does not submit the operation.
   *
   * @param {string} actionName
   */
  async openRowView(actionName) {
    const row = this.actionRow(actionName).first();

    await expect(row).toBeVisible({
      timeout: 30000,
    });

    await row
      .getByRole("button", {
        name: actionName,
        exact: true,
      })
      .click({
        timeout: 15000,
      });

    const dialog = this.dialog();

    await expect(dialog).toBeVisible({
      timeout: 30000,
    });

    return dialog;
  }

  /**
   * New Asset / Maintenance: open rejection interface.
   * Does not submit rejection.
   */
  async openRejectDialog() {
    return this.openRowView("Reject");
  }

  /**
   * Verify the rejection reason required-field message.
   */
  async verifyRejectReasonRequired(dialog = this.dialog()) {
    await expect(
      dialog.getByText("Reason for rejection is required").first(),
    ).toBeVisible({
      timeout: 30000,
    });
  }

  /**
   * New Asset / Maintenance: open approval interface.
   * Does not submit approval.
   */
  async openApproveDialog() {
    return this.openRowView("Approve");
  }

  /**
   * New Joinee: open asset/license assignment interface.
   * Does not submit assignment.
   */
  async openAssignDialog() {
    return this.openRowView("Assign");
  }

  /**
   * NOC: open asset return confirmation interface.
   * Does not submit confirmation.
   */
  async openNocConfirmation() {
    return this.openRowView("Approve");
  }

  /**
   * Personal Device: open audit interface.
   * Does not submit audit.
   */
  async openAuditDialog() {
    return this.openRowView("Audit");
  }

  /**
   * Verify the audit checklist and remarks field.
   */
  async verifyAuditChecklist(dialog = this.dialog()) {
    await Promise.all(
      AUDIT_CHECKLIST.map((item) =>
        expect(dialog.getByText(item).first()).toBeVisible({
          timeout: 30000,
        }),
      ),
    );

    await expect(dialog.getByText("Audit Remarks").first()).toBeVisible({
      timeout: 30000,
    });
  }

  /**
   * Personal Device: open chat panel.
   * Does not send a message.
   */
  async openChatPanel() {
    return this.openRowView("Chat");
  }

  // ==========================================
  // Filters - New Asset / Maintenance
  // ==========================================

  /**
   * Locate a custom filter trigger by exact visible text.
   *
   * @param {string} text
   */
  filterTrigger(text) {
    return this.page.getByText(text, {
      exact: true,
    });
  }

  /**
   * Open a custom filter dropdown.
   *
   * Only opens the filter panel.
   * Does not select an option or apply a filter.
   *
   * @param {string} text
   */
  async openFilter(text) {
    const trigger = this.filterTrigger(text);

    await expect(trigger).toBeVisible({
      timeout: 30000,
    });

    await trigger.click({
      timeout: 30000,
    });
  }
}

module.exports = {
  RequestApprovalsPage,
  CATEGORIES,
  AUDIT_CHECKLIST,
};
