const { expect } = require("@playwright/test");

const escapeRegExp = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

class TechnicalAssetPage {
  constructor(page) {
    this.page = page;

    this.inventoryLink = page.getByRole("link", {
      name: "Inventory",
      exact: true,
    });

    this.technicalTab = page.getByRole("tabpanel", {
      name: "Technical Assets",
    });

    // Filters
    this.filterComboboxes = this.technicalTab.getByRole("combobox");

    // Asset Type / Status / Location are custom React dropdowns rendered as
    // generic divs (no `combobox` ARIA role in the live a11y tree), so they are
    // located by their placeholder text. selectFromCombobox's non-select branch
    // opens them by click and picks the matching option.
    this.assetTypeFilter = this.technicalTab.getByText("Select Asset Type", {
      exact: true,
    });
    this.statusFilter = this.technicalTab.getByText("Select Status", {
      exact: true,
    });
    this.locationFilter = this.technicalTab.getByText("Select Location", {
      exact: true,
    });
    // Rows-per-page is the native "Show X Rows" <select>; keep its behavior.
    this.rowsPerPage = this.filterComboboxes.last();

    // Search
    this.searchInput = this.technicalTab.getByPlaceholder("Search Inventory");

    this.resetSearchButton = this.technicalTab
      .getByRole("button", { name: /reset|clear/i })
      .first();

    this.noRecordsMessage = this.technicalTab.getByText("No records found.", {
      exact: true,
    });

    // Table and pagination
    this.assetTable = this.technicalTab.getByRole("table");
    this.pageIndicator = this.technicalTab.getByText(/Page \d+ of \d+/);

    this.previousButton = this.technicalTab
      .getByRole("button", { name: /previous|prev/i })
      .first();

    this.nextButton = this.technicalTab
      .getByRole("button", { name: /next/i })
      .first();

    // Asset actions
    this.addAssetButton = this.technicalTab
      .getByRole("button", {
        name: /add\s+(new\s+)?(technical\s+)?asset/i,
      })
      .first();

    this.addAssetDialog = page
      .getByRole("dialog")
      .filter({ hasText: /add new asset/i })
      .first();

    // Compatibility alias for the spec's `rowsPerPageSelect` member.
    this.rowsPerPageSelect = this.rowsPerPage;

    // Dialog accessors (restored from historical a10cde4; UI-unverified)
    this.addAssetToggle = this.technicalTab.getByRole("button", {
      name: /add\s+(new\s+)?(technical\s+)?asset/i,
    });

    this.addAssetMenuItem = this.page.getByRole("button", {
      name: "Add Asset",
      exact: true,
    });

    this.bulkUploadMenuItem = page.getByRole("button", {
      name: "Bulk Upload Assets",
      exact: true,
    });
  }

  // ---------- Helpers ----------

  async selectFromCombobox(combobox, value) {
    await expect(combobox).toBeVisible();
    await expect(combobox).toBeEnabled();

    const tagName = await combobox.evaluate((element) =>
      element.tagName.toLowerCase(),
    );

    const text = String(value);

    if (tagName === "select") {
      try {
        await combobox.selectOption(text, { timeout: 3000 });
      } catch {
        await combobox.selectOption({ label: text }, { timeout: 3000 });
      }

      return;
    }

    await combobox.click();

    // Custom filter dropdown items expose the checkbox role.
    const exactOption = this.technicalTab.getByRole("checkbox", {
      name: text,
      exact: true,
    });

    await expect(exactOption).toBeVisible();
    await exactOption.click();
  }

  rows() {
    return this.assetTable.locator("tbody tr");
  }

  async waitForTableState({ allowEmpty = false } = {}) {
    await expect(this.assetTable).toBeVisible();

    await expect
      .poll(
        async () => {
          if ((await this.rows().count()) > 0) {
            return "rows";
          }

          if (
            allowEmpty &&
            (await this.noRecordsMessage.isVisible().catch(() => false))
          ) {
            return "empty";
          }

          return "loading";
        },
        {
          timeout: 20000,
          intervals: [200, 500, 1000],
          message: "Technical Assets table did not reach the expected state",
        },
      )
      .not.toBe("loading");

    if ((await this.rows().count()) > 0) {
      await expect(this.pageIndicator).toBeVisible();
    }
  }

  async waitForTableRows() {
    await this.waitForTableState();
  }

  async waitForSearchResult(assetCode) {
    const matchingRow = this.rowByAssetCode(assetCode);

    await expect
      .poll(
        async () => {
          if (await matchingRow.isVisible().catch(() => false)) {
            return "match";
          }

          if (await this.noRecordsMessage.isVisible().catch(() => false)) {
            return "empty";
          }

          return "loading";
        },
        {
          timeout: 30000,
          intervals: [300, 500, 750, 1000, 1500],
          message: `Search did not complete for asset "${assetCode}"`,
        },
      )
      .not.toBe("loading");
  }

  // ---------- Navigation ----------

  async open() {
    await this.page.goto("/inventory");

    await expect(this.technicalTab).toBeVisible();
    await expect(this.assetTable).toBeVisible();

    await this.waitForTableRows();
  }

  // ---------- Table ----------

  rowByAssetCode(assetCode) {
    const code = String(assetCode).trim();

    return this.rows().filter({
      has: this.page.getByRole("cell", {
        name: code,
        exact: true,
      }),
    });
  }

  async verifyTechnicalAssetTable() {
    await expect(this.technicalTab).toBeVisible();
    await expect(this.assetTable).toBeVisible();

    const headers = [
      "Asset Code",
      "Asset Type",
      "Location",
      "Status",
      "Actions",
    ];

    await Promise.all(
      headers.map((header) =>
        expect(
          this.assetTable.getByRole("columnheader", {
            name: new RegExp(escapeRegExp(header), "i"),
          }),
        ).toBeVisible(),
      ),
    );

    await this.waitForTableRows();
    await expect(this.pageIndicator).toBeVisible();
  }

  async verifyAssetRow(assetCode, expectedValues = []) {
    const row = this.rowByAssetCode(assetCode);

    await expect(row).toBeVisible();

    await Promise.all(
      expectedValues.map((value) => expect(row).toContainText(value)),
    );
  }

  // ---------- Filters ----------

  async filterByAssetType(value) {
    await this.selectFromCombobox(this.assetTypeFilter, value);
    await this.waitForTableState({ allowEmpty: true });
  }

  async filterByStatus(value) {
    await this.selectFromCombobox(this.statusFilter, value);
    await this.waitForTableState({ allowEmpty: true });
  }

  async filterByLocation(value) {
    await this.selectFromCombobox(this.locationFilter, value);
    await this.waitForTableState({ allowEmpty: true });
  }

  // Spec-called accessor (restored from a10cde4; UI-unverified):
  // returns the selected-value element for a given filter chip label.
  selectedFilterValue(label) {
    return this.technicalTab
      .locator("strong")
      .filter({ hasText: label })
      .locator("..");
  }

  // ---------- Search ----------

  async searchAsset(assetCode) {
    const searchValue = String(assetCode);

    await expect(this.searchInput).toBeVisible();
    await expect(this.searchInput).toBeEnabled();

    await this.searchInput.fill(searchValue);
    await expect(this.searchInput).toHaveValue(searchValue);

    await this.waitForSearchResult(searchValue);

    const matchingRow = this.rowByAssetCode(searchValue);

    if (await matchingRow.isVisible().catch(() => false)) {
      await Promise.all(
        ["View", "Edit", "History"].map((actionName) =>
          expect(
            matchingRow.getByRole("button", {
              name: actionName,
              exact: true,
            }),
          ).toBeVisible(),
        ),
      );

      return;
    }

    await expect(this.noRecordsMessage).toBeVisible();
  }

  async clearSearch() {
    await expect(this.searchInput).toBeVisible();

    const currentValue = await this.searchInput.inputValue();

    if (currentValue !== "") {
      await expect(this.resetSearchButton).toBeVisible();
      await expect(this.resetSearchButton).toBeEnabled();

      await this.resetSearchButton.click();
    } else {
      await this.searchInput.fill("");
    }

    await expect(this.searchInput).toHaveValue("");

    await expect(this.noRecordsMessage).toBeHidden({
      timeout: 30000,
    });

    await this.waitForTableRows();

    await expect(this.pageIndicator).toContainText("Page 1");
    await expect(this.rows().first()).toBeVisible();
  }

  // ---------- Row actions ----------

  async clickRowAction(assetCode, actionName) {
    await this.searchAsset(assetCode);

    const row = this.rowByAssetCode(assetCode);

    await expect(row).toBeVisible();

    const button = row.getByRole("button", {
      name: actionName,
      exact: true,
    });

    await expect(button).toBeVisible();
    await expect(button).toBeEnabled();

    await button.click();
  }

  async viewAsset(assetCode) {
    await this.clickRowAction(assetCode, "View");
  }

  async editAsset(assetCode) {
    await this.clickRowAction(assetCode, "Edit");
  }

  async viewAssetHistory(assetCode) {
    await this.clickRowAction(assetCode, "History");
  }

  // ---------- Add asset ----------

  async openAddAssetDialog() {
    await expect(this.addAssetButton).toBeVisible();
    await expect(this.addAssetButton).toBeEnabled();

    await this.addAssetButton.click();

    await expect(this.addAssetDialog).toBeVisible();
  }

  // ---------- Pagination ----------

  async goToNextPage() {
    await expect(this.nextButton).toBeVisible();
    await expect(this.nextButton).toBeEnabled();

    const previousPage = (await this.pageIndicator.innerText()).trim();

    await this.nextButton.click();

    await expect(this.pageIndicator).not.toHaveText(previousPage);

    await this.waitForTableRows();
  }

  async goToPreviousPage() {
    await expect(this.previousButton).toBeVisible();
    await expect(this.previousButton).toBeEnabled();

    const previousPage = (await this.pageIndicator.innerText()).trim();

    await this.previousButton.click();

    await expect(this.pageIndicator).not.toHaveText(previousPage);

    await this.waitForTableRows();
  }

  async selectRowsPerPage(value) {
    await this.selectFromCombobox(this.rowsPerPage, value);

    await this.waitForTableState({ allowEmpty: true });
  }

  // Spec-called pagination aliases (restored from a10cde4; delegate to the
  // current assertion-rich implementations so behavior is preserved).
  async clickNextPage() {
    await this.goToNextPage();
  }

  async clickPreviousPage() {
    await this.goToPreviousPage();
  }

  // ---------- Dialog accessors (restored from a10cde4; UI-unverified) ----------

  dialog() {
    return this.page.getByRole("dialog").last();
  }

  formSelect(index) {
    return this.dialog().locator("select").nth(index);
  }

  assetTypeSelect() {
    return this.formSelect(0);
  }

  locationSelect() {
    return this.formSelect(1);
  }

  statusSelect() {
    return this.formSelect(2);
  }

  saveButton() {
    return this.dialog().getByRole("button", {
      name: "Save",
      exact: true,
    });
  }

  addButton() {
    return this.dialog().getByRole("button", {
      name: "Add",
      exact: true,
    });
  }

  cancelButton() {
    return this.dialog().getByRole("button", {
      name: "Cancel",
      exact: true,
    });
  }

  modelInput() {
    return this.dialog().getByPlaceholder("Enter Model Name");
  }

  storageInput() {
    return this.dialog().getByPlaceholder("Enter Storage");
  }

  osInput() {
    return this.dialog().getByPlaceholder("Enter OS");
  }

  ramInput() {
    return this.dialog().getByPlaceholder("Enter RAM size");
  }

  processorInput() {
    return this.dialog().getByPlaceholder("Enter Processor Details");
  }

  purchaseAmountInput() {
    return this.dialog().getByPlaceholder("Enter Purchase Amount");
  }

  purchaseDateInput() {
    return this.dialog().locator('input[type="date"]');
  }

  assetCodeInput() {
    return this.dialog().getByPlaceholder("Auto-generated");
  }

  remarksInput() {
    return this.dialog().getByPlaceholder("Additional notes about the asset");
  }

  // ---------- Add / bulk-upload form (restored from a10cde4; UI-unverified) ----------

  async openAddAssetForm() {
    await expect(this.addAssetButton).toBeVisible();
    await expect(this.addAssetButton).toBeEnabled();

    await this.addAssetButton.click();

    await expect(this.addAssetMenuItem).toBeVisible();
    await this.addAssetMenuItem.click();

    await expect(this.dialog()).toContainText("Add New Asset");
  }

  async openBulkUploadForm() {
    await expect(this.addAssetButton).toBeVisible();
    await expect(this.addAssetButton).toBeEnabled();

    await this.addAssetButton.click();

    await expect(this.bulkUploadMenuItem).toBeVisible();
    await this.bulkUploadMenuItem.click();

    await expect(this.dialog()).toContainText("Bulk Upload Assets");
  }

  async verifyAssetFormFields({ edit = false } = {}) {
    const expectedTitle = edit ? "Edit Asset" : "Add New Asset";

    await expect(this.dialog()).toContainText(expectedTitle);

    await expect(this.formSelect(0)).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Auto-generated"),
    ).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Enter Model Name"),
    ).toBeVisible();

    await expect(this.dialog().getByPlaceholder("Enter Storage")).toBeVisible();

    await expect(this.dialog().getByPlaceholder("Enter OS")).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Enter RAM size"),
    ).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Enter Processor Details"),
    ).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Enter Purchase Amount"),
    ).toBeVisible();

    await expect(this.dialog().locator('input[type="date"]')).toBeVisible();

    await expect(this.formSelect(1)).toBeVisible();
    await expect(this.formSelect(2)).toBeVisible();

    await expect(
      this.dialog().getByPlaceholder("Additional notes about the asset"),
    ).toBeVisible();
  }

  async fillValidAssetData({
    assetType,
    model,
    storage,
    os,
    ram,
    processor,
    purchaseAmount,
    purchaseDate,
    location,
    status,
    remarks,
  }) {
    await this.assetTypeSelect().selectOption({
      label: assetType,
    });

    await this.modelInput().fill(model);
    await this.storageInput().fill(storage);
    await this.osInput().fill(os);
    await this.ramInput().fill(ram);
    await this.processorInput().fill(processor);
    await this.purchaseAmountInput().fill(String(purchaseAmount));
    await this.purchaseDateInput().fill(purchaseDate);

    await this.locationSelect().selectOption({
      label: location,
    });

    await this.statusSelect().selectOption({
      label: status,
    });

    await this.remarksInput().fill(remarks);
  }

  // Object-form file input to match the spec's call:
  // chooseBulkUploadFile({ name, mimeType, buffer })
  async chooseBulkUploadFile({ name, mimeType, buffer }) {
    await this.dialog()
      .locator('input[type="file"]')
      .setInputFiles({
        name,
        mimeType,
        buffer,
      });

    await expect(
      this.dialog().getByRole("button", {
        name: "Upload",
        exact: true,
      }),
    ).toBeEnabled();
  }

  async cancelDialog() {
    await this.cancelButton().click();
    await expect(this.dialog()).toBeHidden();
  }

  async clickSave() {
    await this.saveButton().click();
  }

  async clickAdd() {
    await this.addButton().click();
  }

  async clearRequiredEditField() {
    await this.modelInput().clear();
  }

  async clearRequiredAddFields() {
    await this.modelInput().clear();
  }

  async enterNegativePurchaseAmount() {
    await this.purchaseAmountInput().fill("-1");
  }

  async enterFuturePurchaseDate() {
    const futureDate = new Date();

    futureDate.setDate(futureDate.getDate() + 30);

    const year = futureDate.getFullYear();
    const month = String(futureDate.getMonth() + 1).padStart(2, "0");
    const day = String(futureDate.getDate()).padStart(2, "0");

    await this.purchaseDateInput().fill(`${year}-${month}-${day}`);
  }

  async enterAssetDataForCancel() {
    await this.modelInput().fill("Cancel Test Asset");
    await this.storageInput().fill("500GB");
  }

  async verifyDialogRemainsOpen() {
    await expect(this.dialog()).toBeVisible();
  }

  async closeDialog() {
    await this.dialog()
      .getByRole("button", {
        name: "Close",
      })
      .first()
      .click();

    await expect(this.dialog()).toBeHidden();
  }

  // ---------- Details / history dialogs (restored from a10cde4; UI-unverified) ----------

  async verifyAssetDetails(assetCode) {
    await expect(this.dialog()).toContainText("Asset Details");
    await expect(this.dialog()).toContainText(assetCode);

    const fields = [
      "Asset Code",
      "Asset Type",
      "Environment",
      "Data Classification",
      "Model",
      "Storage",
      "Operating System",
      "RAM",
      "Processor",
      "Price",
      "Purchase Date",
      "Status",
      "Remarks",
      "Location",
    ];

    await Promise.all(
      fields.map((field) => expect(this.dialog()).toContainText(field)),
    );
  }

  async verifyHistory() {
    await expect(this.dialog()).toContainText("Asset History");
    await expect(this.dialog().getByRole("list")).toBeVisible();
  }
}

module.exports = { TechnicalAssetPage };
