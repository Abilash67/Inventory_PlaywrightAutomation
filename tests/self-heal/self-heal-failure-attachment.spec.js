// Failure-path attachment verification for the deterministic self-healing
// utility (Phase 2 follow-up).
//
// This single test is INTENTIONALLY failing. Its purpose is NOT to prove that
// recovery works (the passing 13-test suite in ./self-heal.spec.js covers
// that). Its purpose is to prove that, when a test that used the selfHeal
// fixture fails, the fixture's teardown still attaches the recovery report to
// the failed test — i.e. diagnostic retention on the failure path.
//
// It must be run alone, isolated from the ordinary suite, with the dedicated
// config and an exact file filter:
//
//   npx playwright test -c tests/self-heal/self-heal.config.js self-heal-failure-attachment.spec.js
//
// A non-zero exit from this file is EXPECTED and is the correct outcome — it
// proves the intended failure occurred. Retention of the attachment is
// verified separately by inspecting the generated HTML report (see the run
// log), not by this test passing.
//
// No live Inventory application access, no authentication, no network: a
// locally controlled DOM only.
const { expect } = require("@playwright/test");
const { test } = require("../../fixtures/selfHeal");

test(
  "retains the recovery report on an intentionally failing test (attachment retention)",
  async ({ page, selfHeal }) => {
    await page.setContent(
      `<button id="legacy" type="button">Legacy Save</button>
       <button id="current" type="button">Save</button>`,
    );

    // Trigger a real recovery event BEFORE the intentional failure: the
    // primary points at an OLD control id that no longer exists in the DOM
    // (simulating a UI locator change); the explicit fallback is the current
    // control. Recovery must kick in (healed === true) and the postcondition
    // (focus on the current control) must verify the business outcome.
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

    // The recovery record was generated and is meaningful. These assertions
    // run (and must pass) BEFORE the intentional failure below, proving a
    // real primary->fallback recovery event occurred on this failed test.
    expect(record.healed).toBe(true);
    expect(record.resolution.selected).toBe("fallback#1");
    expect(record.resolution.result).toBe("resolved");
    expect(record.action.outcome).toBe("verified");

    // Intentional failure: the record above has already been captured by this
    // test's per-test recovery logger, and the fixture teardown — which runs
    // after this test body throws — attaches the full recovery report to this
    // FAILED test. Failing here is the whole point: it exercises the
    // failure-path attachment. The message identifies the failure as
    // deliberate so the report reads unambiguously.
    expect(
      false,
      "intentional-failure: recovery attachment retention on failed test",
    ).toBe(true);
  },
);
