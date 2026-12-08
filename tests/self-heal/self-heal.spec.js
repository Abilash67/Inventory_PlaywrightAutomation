// Independent tests for the deterministic self-healing utility.
//
// These tests run against a locally controlled DOM (page.setContent) under
// the isolated runner in ./self-heal.config.js — no Inventory application
// access, no authentication setup, no network. They exercise the utility
// directly (utils/selfHeal.js) so behavior can be asserted precisely.
const { test, expect } = require("@playwright/test");
const {
  resolve,
  act,
  healAndAct,
  SelfHealError,
  createRecoveryLogger,
} = require("../../utils/selfHeal");

const FAST = 500;

// A page that always returns 0 / >1 / a hidden element / a disabled element
// / an element that never becomes visible, to drive the rejection paths.
test.beforeEach(async ({ page }) => {
  await page.setContent(
    `<button id="ok" type="button">Primary</button>
     <button id="fallback" type="button">Fallback</button>
     <button id="dup1" type="button">Dup</button>
     <button id="dup2" type="button">Dup</button>
     <button id="hidden" type="button" style="display:none">Hidden</button>
     <button id="disabled" type="button" disabled>Disabled</button>`,
  );
});

test("primary locator succeeds without recovery", async ({ page }) => {
  const { locator, healed, selected, record } = await resolve({
    primary: page.locator("#ok"),
    label: "save",
    timeout: FAST,
  });

  expect(healed).toBe(false);
  expect(selected).toBe("primary");
  expect(record.healed).toBe(false);
  expect(record.resolution.selected).toBe("primary");
  await expect(locator).toBeVisible();
});

test("primary fails and a valid fallback succeeds", async ({ page }) => {
  const { healed, selected, record } = await resolve({
    primary: page.locator("#missing"),
    fallbacks: [page.locator("#fallback")],
    label: "save",
    timeout: FAST,
  });

  expect(healed).toBe(true);
  expect(selected).toBe("fallback#1");
  expect(record.healed).toBe(true);
  expect(record.resolution.selected).toBe("fallback#1");
  expect(record.resolution.attempts[0].reason).toBe("not-found");
});

// Assert that a promise rejects with a SelfHealError carrying the expected
// code, then hand the error back for record-level assertions.
// (Playwright's expect has no rejects.toSatisfy; this keeps assertions
// explicit and readable.)
async function rejectsWith(code, promise, label) {
  let thrown = null;

  try {
    await promise;
  } catch (err) {
    thrown = err;
  }

  expect(thrown, label ?? "rejection").toBeInstanceOf(SelfHealError);
  expect(thrown.code).toBe(code);
  return thrown;
}

test("all locators fail and recovery fails safely", async ({ page }) => {
  const err = await rejectsWith(
    "resolution-failed",
    resolve({
      primary: page.locator("#missing1"),
      fallbacks: [page.locator("#missing2")],
      label: "save",
      timeout: FAST,
    }),
    "resolution-failed",
  );

  expect(err.record.resolution.attempts).toHaveLength(2);
});

test("multiple matching elements are rejected, never auto-selected", async ({
  page,
}) => {
  const dup = page.getByText("Dup");
  await expect(dup.count()).resolves.toBe(2);

  const err = await rejectsWith(
    "resolution-failed",
    resolve({ primary: dup, label: "dup", timeout: FAST }),
    "ambiguous rejection",
  );

  expect(err.record.resolution.attempts[0].reason).toBe("ambiguous");
});

test("a hidden fallback is rejected", async ({ page }) => {
  const err = await rejectsWith(
    "resolution-failed",
    resolve({
      primary: page.locator("#missing"),
      fallbacks: [page.locator("#hidden")],
      label: "save",
      timeout: FAST,
    }),
    "hidden fallback rejection",
  );

  expect(err.record.resolution.attempts[1].reason).toBe("timeout");
});

test("a disabled fallback is rejected", async ({ page }) => {
  const err = await rejectsWith(
    "resolution-failed",
    resolve({
      primary: page.locator("#missing"),
      fallbacks: [page.locator("#disabled")],
      label: "save",
      timeout: FAST,
    }),
    "disabled fallback rejection",
  );

  expect(err.record.resolution.attempts[1].reason).toBe("disabled");
});

test("non-locator application errors are not treated as locator failures", async ({
  page,
}) => {
  const failingCandidate = {
    label: "primary",
    locator: {
      async count() {
        // Simulates a programming/application error, not a locator issue.
        throw new TypeError("Cannot read properties of undefined");
      },
    },
  };

  const err = await rejectsWith(
    "ineligible-error",
    resolve({
      primary: failingCandidate,
      fallbacks: [page.locator("#fallback")],
      label: "save",
      timeout: FAST,
    }),
    "ineligible-error rejection",
  );

  expect(err.causes[0]).toBeInstanceOf(TypeError);
  // No fallback was attempted: the original error is preserved.
  expect(err.record.failure.code).toBe("ineligible-error");
});

test("action errors do not cause blind action retries", async ({ page }) => {
  const record = { healed: false, action: null, postcondition: null, failure: null };

  // The action always throws; postcondition confirms the state did not
  // change, so recovery fails and the outcome is reported as action-failed
  // after exactly one attempt.
  const err = await rejectsWith(
    "action-failed",
    act(
      page,
      { locator: page.locator("#ok"), healed: false, record },
      {
        action: () => {
          throw new Error("simulated action failure");
        },
        postcondition: () => false,
      },
    ),
    "action-failed rejection",
  );

  expect(err.causes[0].message).toBe("simulated action failure");
  expect(record.action.attempts).toBe(1);
  expect(record.action.outcome).toBe("action-error-failed");
});

test("postcondition failure is reported correctly", async ({ page }) => {
  const record = { healed: false, action: null, postcondition: null, failure: null };

  const err = await rejectsWith(
    "postcondition-failed",
    act(
      page,
      { locator: page.locator("#ok"), healed: false, record },
      {
        action: async (locator) => {
          await locator.click();
        },
        postcondition: () => false,
      },
    ),
    "postcondition-failed rejection",
  );

  expect(err.code).toBe("postcondition-failed");
  expect(record.action.outcome).toBe("postcondition-failed");
});

test("a passed postcondition turns an action error into a verified outcome", async ({
  page,
}) => {
  const record = { healed: false, action: null, postcondition: null, failure: null };

  await act(
    page,
    { locator: page.locator("#ok"), healed: false, record },
    {
      // The click times out (element hidden behind nothing but the action
      // itself is faked to throw after reaching the page).
      action: async (locator) => {
        await locator.click();
        throw new Error("timeout after click");
      },
      postcondition: () => true,
    },
  );

  expect(record.action.attempts).toBe(1);
  expect(record.action.outcome).toBe("action-error-verified");
  expect(record.failure).toBeNull();
});

test("original error details remain available after recovery fails", async ({
  page,
}) => {
  let thrown;

  try {
    await resolve({
      primary: page.locator("#missing"),
      fallbacks: [
        page.locator("#hidden"),
        { label: "disabled", locator: page.locator("#disabled") },
      ],
      label: "save",
      timeout: FAST,
    });
  } catch (err) {
    thrown = err;
  }

  expect(thrown).toBeInstanceOf(SelfHealError);
  expect(thrown.code).toBe("resolution-failed");

  // Every candidate attempt and its reason is preserved.
  const attempts = thrown.record.resolution.attempts;
  expect(attempts).toHaveLength(3);
  expect(attempts[0].reason).toBe("not-found");
  expect(attempts[1].reason).toBe("timeout");
  expect(attempts[2].reason).toBe("disabled");
  expect(thrown.record.failure.code).toBe("resolution-failed");
  expect(thrown.message).toContain("no usable candidate");
});

test("recovery records remain isolated between tests", async ({ page }) => {
  // Each logger instance is per-test and carries no shared state.
  const loggerA = createRecoveryLogger({ test: "A" });
  const loggerB = createRecoveryLogger({ test: "B" });

  await healAndAct(
    page,
    {
      label: "save",
      primary: page.locator("#ok"),
      action: async (locator) => {
        await locator.click();
      },
    },
    loggerA,
  );

  expect(loggerA.records).toHaveLength(1);
  expect(loggerA.records[0].context.test).toBe("A");
  expect(loggerA.records[0].healed).toBe(false);
  expect(loggerA.records[0].action.outcome).toBe("succeeded-unverified");
  expect(loggerB.records).toHaveLength(0);

  // Attach writes one report per logger with no cross-contamination.
  const infoA = makeFakeTestInfo();
  const infoB = makeFakeTestInfo();

  loggerA.attach(infoA);
  loggerB.attach(infoB);

  expect(infoA.attachments[0].contentType).toBe("application/json");
  const reportA = JSON.parse(infoA.attachments[0].body);
  const reportB = JSON.parse(infoB.attachments[0].body);

  expect(reportA.summary.recordCount).toBe(1);
  expect(reportA.context.test).toBe("A");
  expect(reportB.summary.recordCount).toBe(0);
  expect(reportB.context.test).toBe("B");
});

// Exercises the REAL opt-in fixture (fixtures/selfHeal.js) end to end:
// healAndAct is wired to this test's page + recovery logger, and the report
// is auto-attached to testInfo on fixture teardown.
const fixtureTest = require("../../fixtures/selfHeal").test;

fixtureTest(
  "selfHeal fixture heals via fallback and verifies the outcome",
  async ({ page, selfHeal }) => {
    await page.setContent(
      `<button id="legacy" type="button">Legacy Save</button>
       <button id="current" type="button">Save</button>`,
    );

    // The primary points at an OLD control id that no longer exists in the
    // DOM (simulating a UI locator change); the fallback is the current
    // control. Recovery must kick in (healed === true), and the
    // postcondition (focus on the current control) must verify the
    // business outcome — not just the click.
    const { record } = await selfHeal.healAndAct({
      label: "save",
      primary: page.locator("#legacy-renamed"),
      fallbacks: [page.locator("#current")],
      action: async (locator) => {
        await locator.click();
      },
      postcondition: async (locator) => {
        try {
          await expect(locator).toBeFocused();
          return true;
        } catch {
          return false;
        }
      },
    });

    expect(record.healed).toBe(true);
    expect(record.resolution.selected).toBe("fallback#1");
    expect(record.action.outcome).toBe("verified");
  },
);

// Minimal testInfo stand-in for the attach() contract.
function makeFakeTestInfo() {
  const attachments = [];
  return {
    attach(name, options) {
      attachments.push({ name, ...options });
    },
    _attachments: attachments,
    get attachments() {
      return attachments;
    },
  };
}
