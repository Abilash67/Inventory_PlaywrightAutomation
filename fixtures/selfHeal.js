// Opt-in self-healing fixture.
//
// Composed on top of `appFixtures` (one-directional, in the same style as
// `fixtures/test-data.js`), so an existing spec that imports `appFixtures`
// is unaffected. A spec opts in by importing this file instead:
//
//   const { test, expect } = require("../../fixtures/selfHeal");
//
//   test("example", async ({ selfHeal, page }) => {
//     const { record } = await selfHeal.healAndAct({
//       label: "Save button",
//       primary: page.getByRole("button", { name: "Save" }),
//       fallbacks: [page.getByRole("button", { name: "Confirm" })],
//       action: async (locator) => {
//         await locator.click();
//       },
//       postcondition: async (locator, p) => {
//         return p.getByText("Saved").isVisible().catch(() => false);
//       },
//     });
//     // record.healed -> did recovery kick in? record.action.outcome -> ?
//   });
//
// The recovery report is attached to the test automatically on fixture
// teardown (visible in the existing HTML report), so a spec does not need
// to call anything else.
const { test: appTest, expect } = require("./appFixtures");
const { createRecoveryLogger, selfHeal: bindSelfHeal } = require("../utils/selfHeal");

const test = appTest.extend({
  // One recovery logger per test (no shared mutable state between tests).
  // The report is attached to the test on teardown so it shows up in the
  // existing HTML reporter without any reporter-configuration change.
  //
  // testInfo is the fixture's third positional argument (options, use,
  // testInfo) — it is not requestable by name. The first argument is the
  // (empty) fixture-options object, as with the testData fixture.
  recoveryLogger: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, testInfo) => {
      const logger = createRecoveryLogger({
        test: testInfo.titlePath.join(" > "),
        file: testInfo.titlePath[0] || "",
      });

      await use(logger);

      logger.attach(testInfo);
    },
    { auto: false },
  ],

  // The bound API: resolve / act / healAndAct wired to this test's page and
  // recovery logger. Importing this fixture does not change any other
  // fixture's behavior.
  selfHeal: async ({ page, recoveryLogger }, use) => {
    await use(bindSelfHeal(page, { logger: recoveryLogger }));
  },
});

module.exports = {
  test,
  expect,
};
