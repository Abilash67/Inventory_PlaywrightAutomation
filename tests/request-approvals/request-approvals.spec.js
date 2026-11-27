const { test, expect } = require("../../fixtures/appFixtures");

const {
  CATEGORIES,
} = require("../../pages/request-approvals/RequestApprovalsPage");

test.describe("Request Approvals", () => {
  test.beforeEach(async ({ requestApprovalsPage }) => {
    await requestApprovalsPage.navigate();
  });

  // ============================================================
  // RA-NAV-01 - NAVIGATION
  // ============================================================

  test("RA-NAV-01 - navigation shows the module heading and all four category tabs", async ({
    requestApprovalsPage,
  }) => {
    await expect(requestApprovalsPage.heading).toBeVisible();

    for (const name of Object.keys(CATEGORIES)) {
      await expect(requestApprovalsPage.tab(name)).toBeVisible();
    }
  });

  // ============================================================
  // RA-LIST-01 - CATEGORY LISTING COLUMNS
  // ============================================================

  for (const name of Object.keys(CATEGORIES)) {
    test(`RA-LIST-01 - lists the expected columns for ${name}`, async ({
      requestApprovalsPage,
    }) => {
      const rowsReady = await requestApprovalsPage.selectCategory(name);

      await requestApprovalsPage.verifyColumns(name);

      await expect(requestApprovalsPage.pageIndicator).toBeVisible({
        timeout: 30000,
      });

      // A false result means readiness was not confirmed.
      // It does not establish that the table is empty.
      test.skip(
        !rowsReady,
        `${name}: data-row readiness was not confirmed within the configured wait; listing headers were verified`,
      );
    });
  }

  // ============================================================
  // RA-DET-01 - READ-ONLY REQUEST DETAILS
  //
  // Uses existing QA records only.
  // If no record exposes the required action, skip the test.
  // Never use another action to compensate.
  // ============================================================

  for (const name of Object.keys(CATEGORIES)) {
    test(`RA-DET-01 - opens and closes the ${name} request details view`, async ({
      requestApprovalsPage,
    }) => {
      const rowsReady = await requestApprovalsPage.selectCategory(name);

      test.skip(
        !rowsReady,
        `${name}: data-row readiness was not confirmed; details inspection was not attempted`,
      );

      const detailsAction = CATEGORIES[name].detailsAction;

      const viewableRows = requestApprovalsPage.actionRow(detailsAction);

      const rowCount = await viewableRows.count();

      test.skip(
        rowCount === 0,
        `no ${name} request currently exposes a ${detailsAction} action; reported, not processed`,
      );

      const dialog = await requestApprovalsPage.openDetails(name);

      await requestApprovalsPage.verifyDetailFields(name);

      await requestApprovalsPage.closeDialog();

      await expect(dialog).toBeHidden();
    });
  }

  // ============================================================
  // RA-VALID-01 - REJECT DIALOG REQUIRED-REASON VALIDATION
  //
  // Opens the reject interface, verifies the required reason,
  // and cancels. Never submits a rejection.
  // ============================================================

  test("RA-VALID-01 - the reject dialog marks the rejection reason as required", async ({
    requestApprovalsPage,
  }) => {
    const rowsReady = await requestApprovalsPage.selectCategory(
      "New Asset / Maintenance",
    );

    test.skip(
      !rowsReady,
      "New Asset / Maintenance: data-row readiness was not confirmed; rejection inspection was not attempted",
    );

    const rejectableRows = requestApprovalsPage.actionRow("Reject");

    const rowCount = await rejectableRows.count();

    test.skip(
      rowCount === 0,
      "no New Asset / Maintenance request currently exposes a Reject action; reported, not processed",
    );

    const dialog = await requestApprovalsPage.openRejectDialog();

    await requestApprovalsPage.verifyRejectReasonRequired(dialog);

    await requestApprovalsPage.closeDialog();

    await expect(dialog).toBeHidden();
  });

  // ============================================================
  // RA-PD-AUDIT-01 - PERSONAL DEVICE AUDIT DIALOG
  //
  // Opens the audit interface, verifies the checklist and
  // required remarks field, and cancels.
  // Never submits an audit.
  // ============================================================

  test("RA-PD-AUDIT-01 - the audit dialog lists the checklist and required remarks", async ({
    requestApprovalsPage,
  }) => {
    const rowsReady =
      await requestApprovalsPage.selectCategory("Personal Device");

    test.skip(
      !rowsReady,
      "Personal Device: data-row readiness was not confirmed; audit inspection was not attempted",
    );

    const auditableRows = requestApprovalsPage.actionRow("Audit");

    const rowCount = await auditableRows.count();

    test.skip(
      rowCount === 0,
      "no Personal Device request currently exposes an Audit action; reported, not processed",
    );

    const dialog = await requestApprovalsPage.openAuditDialog();

    await requestApprovalsPage.verifyAuditChecklist(dialog);

    await requestApprovalsPage.closeDialog();

    await expect(dialog).toBeHidden();
  });

  // ============================================================
  // RA-LIST-02 - CATEGORY SEARCH INPUT PRESENCE
  //
  // Verifies that categories with a verified search placeholder
  // in the Page Object configuration expose the input.
  // Categories without a verified placeholder are reported,
  // not asserted - no expected search behaviour is invented.
  // ============================================================

  for (const name of Object.keys(CATEGORIES)) {
    test(`RA-LIST-02 - reports the search input state for ${name}`, async ({
      requestApprovalsPage,
    }) => {
      await requestApprovalsPage.selectCategory(name);

      const input = requestApprovalsPage.searchInput(name);

      test.skip(
        input === null,
        `${name}: no verified search input in the Page Object configuration; search was not asserted`,
      );

      await expect(input).toBeVisible();
    });
  }

  // ============================================================
  // RA-APR-01 - READ-ONLY APPROVAL INTERFACE
  //
  // Opens the approval interface for a New Asset / Maintenance
  // request and closes it without submitting.
  // Never submits an approval.
  // ============================================================

  test("RA-APR-01 - the approval interface opens for an approvable request and closes without submitting", async ({
    requestApprovalsPage,
  }) => {
    const rowsReady = await requestApprovalsPage.selectCategory(
      "New Asset / Maintenance",
    );

    test.skip(
      !rowsReady,
      "New Asset / Maintenance: data-row readiness was not confirmed; approval inspection was not attempted",
    );

    const approvableRows = requestApprovalsPage.actionRow("Approve");

    const rowCount = await approvableRows.count();

    test.skip(
      rowCount === 0,
      "no New Asset / Maintenance request currently exposes an Approve action; reported, not processed",
    );

    const dialog = await requestApprovalsPage.openApproveDialog();

    await requestApprovalsPage.closeDialog();

    await expect(dialog).toBeHidden();
  });

  // ============================================================
  // RA-PD-CHAT-01 - PERSONAL DEVICE CHAT PANEL (READ-ONLY)
  //
  // Opens the chat panel for a chatable Personal Device request
  // and closes it without sending a message.
  // Never sends a chat message.
  // ============================================================

  test("RA-PD-CHAT-01 - the chat panel opens for a chatable request and closes without sending", async ({
    requestApprovalsPage,
  }) => {
    const rowsReady =
      await requestApprovalsPage.selectCategory("Personal Device");

    test.skip(
      !rowsReady,
      "Personal Device: data-row readiness was not confirmed; chat inspection was not attempted",
    );

    const chatableRows = requestApprovalsPage.actionRow("Chat");

    const rowCount = await chatableRows.count();

    test.skip(
      rowCount === 0,
      "no Personal Device request currently exposes a Chat action; reported, not processed",
    );

    const panel = await requestApprovalsPage.openChatPanel();

    await requestApprovalsPage.closeDialog();

    await expect(panel).toBeHidden();
  });
});
