const { test, expect } = require("../../fixtures/test-data");

test.describe("Inventory - Technical Assets", () => {
  test.beforeEach(async ({ page, inventoryPage }) => {
    await page.goto("/", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    await inventoryPage.navigateToInventory();

    // Wait for Inventory UI to finish rendering before opening the tab.
    await inventoryPage.technicalAssets.waitFor({
      state: "visible",
      timeout: 30000,
    });

    await inventoryPage.openTechnicalAssets();
  });

  // ============================================================
  // TABLE
  // ============================================================

  test("displays the Technical Assets table @smoke", async ({
    technicalAssetPage,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-01",
    });

    await technicalAssetPage.verifyTechnicalAssetTable();

    await expect(technicalAssetPage.pageIndicator).toBeVisible();

    await expect(technicalAssetPage.searchInput).toBeVisible();
  });

  // ============================================================
  // FILTERS
  // ============================================================

  test("applies multiple filters simultaneously", async ({
    technicalAssetPage,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-05",
    });

    await technicalAssetPage.filterByAssetType("Desktop");

    await technicalAssetPage.filterByStatus("Available");

    await technicalAssetPage.filterByLocation("Kochi");

    await expect(
      technicalAssetPage.selectedFilterValue("Selected Asset Type:"),
    ).toContainText("Desktop");

    await expect(
      technicalAssetPage.selectedFilterValue("Selected Status:"),
    ).toContainText("Available");

    await expect(
      technicalAssetPage.selectedFilterValue("Selected Location:"),
    ).toContainText("Kochi");

    const rows = technicalAssetPage.rows();

    await expect
      .poll(() => rows.count(), {
        timeout: 10000,
        intervals: [200, 500, 1000],
      })
      .toBeGreaterThan(0);

    const rowCount = await rows.count();

    for (let i = 0; i < rowCount; i++) {
      const row = rows.nth(i);

      await expect(row).toContainText("Desktop");
      await expect(row).toContainText("Available");
      await expect(row).toContainText("Kochi");
    }
  });

  // ============================================================
  // SEARCH
  // ============================================================

  test("displays no results for a non-matching search", async ({
    technicalAssetPage,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-05",
    });

    await technicalAssetPage.searchAsset("NON_EXISTING_ASSET_99999");

    await expect(
      technicalAssetPage.technicalTab.getByText("No records found.", {
        exact: true,
      }),
    ).toBeVisible();
  });

  test("clears search and restores the table", async ({
    technicalAssetPage,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-05",
    });

    // Make sure the initial table has actually rendered before
    // capturing the expected row count.
    await technicalAssetPage.waitForTableRows();

    const initialRows = await technicalAssetPage.rows().count();

    expect(initialRows).toBeGreaterThan(0);

    await technicalAssetPage.searchAsset("TV-DT-6863");

    await expect(technicalAssetPage.rows()).toHaveCount(1);

    await technicalAssetPage.clearSearch();

    await expect
      .poll(() => technicalAssetPage.rows().count(), {
        timeout: 15000,
        intervals: [200, 500, 1000],
      })
      .toBe(initialRows);
  });

  // ============================================================
  // PAGINATION
  // ============================================================

  test("changes rows per page", async ({ technicalAssetPage }) => {
    const rowsPerPage = technicalAssetPage.rowsPerPageSelect;

    await expect(rowsPerPage).toBeVisible();

    const currentValue = await rowsPerPage.inputValue();

    const options = await rowsPerPage
      .locator("option")
      .evaluateAll((options) => options.map((option) => option.value));

    const newValue = options.find((value) => value !== currentValue);

    expect(newValue).toBeTruthy();

    await technicalAssetPage.selectRowsPerPage(newValue);

    await expect(rowsPerPage).toHaveValue(newValue);

    const visibleRows = await technicalAssetPage.rows().count();

    expect(visibleRows).toBeGreaterThan(0);
    expect(visibleRows).toBeLessThanOrEqual(Number(newValue));
  });

  test("moves between asset pages using Previous and Next", async ({
    technicalAssetPage,
  }) => {
    await expect(technicalAssetPage.previousButton).toBeDisabled();

    await technicalAssetPage.clickNextPage();

    await expect(technicalAssetPage.previousButton).toBeEnabled();

    await expect(technicalAssetPage.pageIndicator).toContainText("Page 2");

    await technicalAssetPage.clickPreviousPage();

    await expect(technicalAssetPage.previousButton).toBeDisabled();

    await expect(technicalAssetPage.pageIndicator).toContainText("Page 1");
  });

  // ============================================================
  // VIEW / EDIT / HISTORY
  // ============================================================

  test("opens asset details, edit form, and history", async ({
    page,
    technicalAssetPage,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-04",
    });

    const assetCode = "TV-DT-6863";

    await technicalAssetPage.viewAsset(assetCode);

    await technicalAssetPage.verifyAssetDetails(assetCode);

    await technicalAssetPage.closeDialog();

    await technicalAssetPage.editAsset(assetCode);

    await technicalAssetPage.verifyAssetFormFields({
      edit: true,
    });

    await expect(
      page.getByRole("dialog").getByRole("button", {
        name: "Save",
        exact: true,
      }),
    ).toBeVisible();

    await page
      .getByRole("dialog")
      .getByRole("button", {
        name: "Cancel",
        exact: true,
      })
      .click();

    await technicalAssetPage.viewAssetHistory(assetCode);

    await technicalAssetPage.verifyHistory();

    await expect(page.getByRole("dialog")).toContainText(
      "Asset added to inventory",
    );
  });

  // ============================================================
  // ADD ASSET FORM
  // ============================================================

  test("opens the add asset form with all supported fields", async ({
    technicalAssetPage,
  }) => {
    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.cancelDialog();

    await expect(technicalAssetPage.dialog()).toBeHidden();
  });

  // ============================================================
  // PHASE 1 - ADD VALID ASSET
  // ============================================================

  test("adds a valid Technical Asset and verifies the created record", async ({
    technicalAssetPage,
    testData,
  }, testInfo) => {
    testInfo.annotations.push({
      type: "requirement",
      description: "PR-INV-04",
    });

    const assetData = testData.buildRecord(
      testData.get("technical-asset.json", "newAssetTemplate"),
      {
        model: testData.uniqueValue(
          "Phase1 Test Desktop",
          testInfo.workerIndex,
        ),
      },
    );

    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.fillValidAssetData(assetData);

    const generatedAssetCode = await technicalAssetPage
      .assetCodeInput()
      .inputValue();

    expect(generatedAssetCode).toBeTruthy();

    await technicalAssetPage.clickAdd();

    await expect(technicalAssetPage.dialog()).toBeHidden();

    await technicalAssetPage.searchAsset(generatedAssetCode);

    await expect
      .poll(() => technicalAssetPage.rows().count(), {
        timeout: 15000,
        intervals: [200, 500, 1000],
      })
      .toBe(1);

    await technicalAssetPage.verifyAssetRow(generatedAssetCode, [
      assetData.assetType,
      assetData.location,
      assetData.status,
    ]);

    await technicalAssetPage.viewAsset(generatedAssetCode);

    await technicalAssetPage.verifyAssetDetails(generatedAssetCode);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.model);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.storage);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.os);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.ram);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.processor);

    await expect(technicalAssetPage.dialog()).toContainText(assetData.remarks);
  });

  // ============================================================
  // EDIT VALIDATION
  // ============================================================

  test("validates required field during Edit", async ({
    technicalAssetPage,
  }) => {
    const assetCode = "TV-DT-6863";

    await technicalAssetPage.editAsset(assetCode);

    await technicalAssetPage.verifyAssetFormFields({
      edit: true,
    });

    await technicalAssetPage.clearRequiredEditField();

    await technicalAssetPage.clickSave();

    await technicalAssetPage.verifyDialogRemainsOpen();

    await expect(technicalAssetPage.dialog()).toBeVisible();
  });

  test("cancels Edit without saving", async ({ technicalAssetPage }) => {
    const assetCode = "TV-DT-6863";

    await technicalAssetPage.editAsset(assetCode);

    await technicalAssetPage.verifyAssetFormFields({
      edit: true,
    });

    await technicalAssetPage.modelInput().fill("Temporary Edit Value");

    await technicalAssetPage.cancelDialog();

    await expect(technicalAssetPage.dialog()).toBeHidden();

    await expect(technicalAssetPage.rowByAssetCode(assetCode)).toBeVisible();
  });

  // ============================================================
  // ADD VALIDATION
  // ============================================================

  test("validates required fields during Add Asset", async ({
    technicalAssetPage,
  }) => {
    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.clearRequiredAddFields();

    await technicalAssetPage.clickAdd();

    await technicalAssetPage.verifyDialogRemainsOpen();

    await expect(technicalAssetPage.dialog()).toBeVisible();
  });

  test("validates negative Purchase Amount", async ({ technicalAssetPage }) => {
    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.enterNegativePurchaseAmount();

    await technicalAssetPage.clickAdd();

    await technicalAssetPage.verifyDialogRemainsOpen();

    await expect(technicalAssetPage.dialog()).toBeVisible();
  });

  test("validates future Purchase Date", async ({ technicalAssetPage }) => {
    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.enterFuturePurchaseDate();

    await technicalAssetPage.clickAdd();

    await technicalAssetPage.verifyDialogRemainsOpen();

    await expect(technicalAssetPage.dialog()).toBeVisible();
  });

  test("cancels Add Asset without saving", async ({ technicalAssetPage }) => {
    await technicalAssetPage.openAddAssetForm();

    await technicalAssetPage.verifyAssetFormFields();

    await technicalAssetPage.enterAssetDataForCancel();

    await technicalAssetPage.cancelDialog();

    await expect(technicalAssetPage.dialog()).toBeHidden();

    await expect(
      technicalAssetPage.rowByAssetCode("Cancel Test Asset"),
    ).toHaveCount(0);
  });

  // ============================================================
  // BULK UPLOAD
  // ============================================================

  test("verifies the bulk upload template link and accepts an Excel file", async ({
    technicalAssetPage,
  }) => {
    await technicalAssetPage.openBulkUploadForm();

    const downloadLink = technicalAssetPage.dialog().getByRole("link", {
      name: /Download Sample Template/i,
    });

    await expect(downloadLink).toBeVisible();

    await expect(downloadLink).toHaveAttribute("href", /addAssets\.xlsx/i);

    const href = await downloadLink.getAttribute("href");

    expect(href).toBe("/assets/addAssets.xlsx");

    await technicalAssetPage.chooseBulkUploadFile({
      name: "technical-assets.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: Buffer.from("technical asset upload test"),
    });

    await expect(
      technicalAssetPage.dialog().getByRole("button", {
        name: "Upload",
        exact: true,
      }),
    ).toBeEnabled();

    await technicalAssetPage.cancelDialog();

    await expect(technicalAssetPage.dialog()).toBeHidden();
  });
});
